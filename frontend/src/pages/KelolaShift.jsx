import { useEffect, useState } from "react";
import AdminTopbar from "../components/AdminTopbar";
import AdminSidebar from "../components/AdminSidebar";
import DeleteConfirmation from "../components/DeleteConfirmation";
import FormModal, { FormField } from "../components/FormModal";
import { shiftAPI } from "../service/api";
import { fieldA11y } from "../utils/formUtils";
import "./KelolaShift.css";

import {
  FiClock,
  FiEdit2,
  FiPlus,
  FiSunrise,
  FiSunset,
  FiTag,
  FiTrash2,
} from "react-icons/fi";

export default function KelolaShift() {
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [initialForm, setInitialForm] = useState(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState({
    nama_shift: "",
    jam_mulai: "",
    jam_selesai: "",
  });

  useEffect(() => {
    fetchShift();
  }, []);

  const fetchShift = async () => {
    try {
      setLoading(true);
      const res = await shiftAPI.getAll();

      if (res.data.success) {
        setShifts(res.data.data);
      }
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (item) => {
    setDeleteItem(item);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteItem) return;

    setIsDeleting(true);
    try {
      await shiftAPI.delete(deleteItem.id_shift);
      fetchShift();
      setShowDeleteModal(false);
      setDeleteItem(null);
    } catch (err) {
      console.log(err);
    } finally {
      setIsDeleting(false);
    }
  };

  const getLastShift = () => {
    if (shifts.length === 0) return null;
    return shifts.reduce((prev, current) => {
      const prevEnd = parseTimeToMinutes(prev.jam_selesai);
      const currEnd = parseTimeToMinutes(current.jam_selesai);
      return currEnd > prevEnd ? current : prev;
    }, shifts[0]);
  };

  const handleShiftNameChange = (value) => {
    const updatedData = { ...formData, nama_shift: value };

    if (!formData.jam_mulai && shifts.length > 0) {
      const lastShift = getLastShift();
      if (lastShift) {
        updatedData.jam_mulai = lastShift.jam_selesai;
      }
    }

    setFormData(updatedData);
    if (formErrors.nama_shift) {
      setFormErrors((prev) => ({ ...prev, nama_shift: undefined }));
    }
  };

  const handleTimeChange = (field) => (e) => {
    const { value } = e.target;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors.jam_mulai || formErrors.jam_selesai) {
      setFormErrors((prev) => ({ ...prev, jam_mulai: undefined, jam_selesai: undefined }));
    }
  };

  const handleOpenModal = (shift = null) => {
    setFormErrors({});
    setSubmitError("");

    if (shift) {
      const data = {
        nama_shift: shift.nama_shift,
        jam_mulai: shift.jam_mulai,
        jam_selesai: shift.jam_selesai,
      };
      setEditingShift(shift);
      setFormData(data);
      setInitialForm(data);
    } else {
      setEditingShift(null);
      const newData = {
        nama_shift: "",
        jam_mulai: "",
        jam_selesai: "",
      };

      const lastShift = getLastShift();
      if (lastShift) {
        newData.jam_mulai = lastShift.jam_selesai;
      }

      setFormData(newData);
      setInitialForm(newData);
    }

    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleReset = () => {
    if (initialForm) setFormData(initialForm);
    setFormErrors({});
    setSubmitError("");
  };

  const parseTimeToMinutes = (time) => {
    if (!time) return null;
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const isShiftOverlapping = (newShift, existingShift) => {
    const newStart = parseTimeToMinutes(newShift.jam_mulai);
    const newEnd = parseTimeToMinutes(newShift.jam_selesai);
    const existingStart = parseTimeToMinutes(existingShift.jam_mulai);
    const existingEnd = parseTimeToMinutes(existingShift.jam_selesai);
    return newStart < existingEnd && newEnd > existingStart;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = {};
    if (!formData.nama_shift?.trim()) errors.nama_shift = "Nama shift wajib diisi";
    if (!formData.jam_mulai) errors.jam_mulai = "Jam mulai wajib diisi";
    if (!formData.jam_selesai) errors.jam_selesai = "Jam selesai wajib diisi";
    setSubmitError("");

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const startMinutes = parseTimeToMinutes(formData.jam_mulai);
    const endMinutes = parseTimeToMinutes(formData.jam_selesai);

    if (startMinutes === null || Number.isNaN(startMinutes) || endMinutes === null || Number.isNaN(endMinutes)) {
      setFormErrors({ jam_mulai: "Format jam tidak valid" });
      return;
    }

    if (startMinutes >= endMinutes) {
      setFormErrors({ jam_selesai: "Jam selesai harus setelah jam mulai" });
      return;
    }
    setFormErrors({});

    const hasOverlap = shifts.some((item) => {
      if (editingShift && item.id_shift === editingShift.id_shift) {
        return false;
      }
      return isShiftOverlapping(formData, item);
    });

    if (hasOverlap) {
      setSubmitError("Shift tersebut bertabrakan dengan shift yang sudah ada. Gunakan jam mulai setelah jam selesai shift sebelumnya.");
      return;
    }

    try {
      setSaving(true);

      if (editingShift) {
        await shiftAPI.update(editingShift.id_shift, formData);
      } else {
        await shiftAPI.create(formData);
      }

      handleCloseModal();
      fetchShift();
    } catch (err) {
      console.log(err);
      setSubmitError(err.response?.data?.message || "Gagal menyimpan shift. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const jamMulaiAutoFilled =
    !editingShift && Boolean(initialForm?.jam_mulai) && formData.jam_mulai === initialForm.jam_mulai;

  return (
    <div className="kelola-shift-page">
      <AdminSidebar />

      <main className="kelola-shift-main">
        {/* TOPBAR */}
        <AdminTopbar />

        {/* CONTENT */}
        <section className="content">
          <div className="header">
            <div>
              <h1>Kelola Shift</h1>
              <p>Kelola data shift kerja</p>
            </div>

            <button className="btn-add" onClick={() => handleOpenModal()}>
              <FiPlus /> Tambah Data
            </button>
          </div>

          {/* TABLE */}
          <div className="table-box">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama Shift</th>
                  <th>Jam Mulai</th>
                  <th>Jam Selesai</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="empty">
                      Loading...
                    </td>
                  </tr>
                ) : shifts.length > 0 ? (
                  shifts.map((item, index) => (
                    <tr key={item.id_shift}>
                      <td>{index + 1}</td>
                      <td>{item.nama_shift}</td>
                      <td>{item.jam_mulai}</td>
                      <td>{item.jam_selesai}</td>

                      <td className="aksi">
                        <FiEdit2 onClick={() => handleOpenModal(item)} />
                        <FiTrash2 onClick={() => handleDelete(item)} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty">
                      Tidak ada data
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* MODAL */}
      <FormModal
        show={showModal}
        title={editingShift ? "Edit Shift" : "Tambah Shift"}
        icon={editingShift ? <FiEdit2 /> : <FiClock />}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        onReset={handleReset}
        saving={saving}
        error={submitError}
      >
        <FormField id="shift-nama" label="Nama Shift" icon={<FiTag />} required full error={formErrors.nama_shift}>
          <input
            {...fieldA11y("shift-nama", formErrors.nama_shift)}
            type="text"
            placeholder="Contoh: Pagi, Siang, Sore"
            value={formData.nama_shift}
            onChange={(e) => handleShiftNameChange(e.target.value)}
            autoFocus
          />
        </FormField>

        <FormField
          id="shift-mulai"
          label="Jam Mulai"
          icon={<FiSunrise />}
          required
          error={formErrors.jam_mulai}
          hint={jamMulaiAutoFilled ? "Otomatis dari jam selesai shift terakhir" : undefined}
        >
          <input
            {...fieldA11y("shift-mulai", formErrors.jam_mulai)}
            type="time"
            value={formData.jam_mulai}
            onChange={handleTimeChange("jam_mulai")}
          />
        </FormField>

        <FormField id="shift-selesai" label="Jam Selesai" icon={<FiSunset />} required error={formErrors.jam_selesai}>
          <input
            {...fieldA11y("shift-selesai", formErrors.jam_selesai)}
            type="time"
            value={formData.jam_selesai}
            onChange={handleTimeChange("jam_selesai")}
          />
        </FormField>
      </FormModal>

      <DeleteConfirmation
        show={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteItem(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Hapus Shift"
        message={`Apakah Anda yakin ingin menghapus shift "${deleteItem?.nama_shift}"? Tindakan ini tidak dapat dibatalkan.`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
