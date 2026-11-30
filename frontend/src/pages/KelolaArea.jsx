import { useEffect, useState } from "react";
import AdminTopbar from "../components/AdminTopbar";
import AdminSidebar from "../components/AdminSidebar";
import DeleteConfirmation from "../components/DeleteConfirmation";
import FormModal, { FormField } from "../components/FormModal";
import { areaAPI } from "../service/api";
import { fieldA11y } from "../utils/formUtils";
import "./KelolaArea.css";

import {
    FiEdit2,
    FiHome,
    FiLayers,
    FiMapPin,
    FiPlus,
    FiToggleRight,
    FiTrash2,
} from "react-icons/fi";

const EMPTY_AREA_FORM = { nama: "", lantai: "1", status: "aktif" };

const toAreaForm = (area) => ({
  nama: area.nama_ruangan || area.nama || "",
  lantai: area.lantai !== undefined ? String(area.lantai) : String(area.deskripsi || "1"),
  status: area.status || "aktif",
});

export default function KelolaArea() {
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingArea, setEditingArea] = useState(null);
  const [formData, setFormData] = useState(EMPTY_AREA_FORM);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchArea();
  }, []);

  const fetchArea = async () => {
    try {
      setLoading(true);
      const res = await areaAPI.getAll();

      if (res.data.success) {
        setAreas(res.data.data || []);
      }
    } catch (err) {
      console.log(err);
      setAreas([]);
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
      await areaAPI.delete(deleteItem.id_ruangan || deleteItem.id_area);
      await fetchArea();
      setShowDeleteModal(false);
      setDeleteItem(null);
    } catch (err) {
      console.log(err);
      alert("Gagal menghapus area. Silakan coba lagi.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenModal = (area = null) => {
    setEditingArea(area);
    setFormData(area ? toAreaForm(area) : EMPTY_AREA_FORM);
    setFormErrors({});
    setSubmitError("");
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingArea(null);
    setFormData(EMPTY_AREA_FORM);
    setFormErrors({});
    setSubmitError("");
  };

  const handleReset = () => {
    setFormData(editingArea ? toAreaForm(editingArea) : EMPTY_AREA_FORM);
    setFormErrors({});
    setSubmitError("");
  };

  const handleChange = (field) => (e) => {
    const { value } = e.target;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = {};
    if (!formData.nama.trim()) errors.nama = "Nama ruangan wajib diisi";
    if (!String(formData.lantai).trim()) errors.lantai = "Lantai wajib diisi";
    setFormErrors(errors);
    setSubmitError("");
    if (Object.keys(errors).length > 0) return;

    try {
      setSaving(true);
      if (editingArea) {
        await areaAPI.update(editingArea.id_ruangan || editingArea.id_area, {
          nama: formData.nama,
          lantai: formData.lantai,
          status: formData.status,
        });
      } else {
        await areaAPI.create({
          nama: formData.nama,
          lantai: formData.lantai,
          status: formData.status,
        });
      }

      handleCloseModal();
      fetchArea();
    } catch (err) {
      console.log(err);
      setSubmitError(err.response?.data?.message || "Terjadi kesalahan saat menyimpan area. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const filteredArea = areas.filter((a) =>
    ((a.nama_ruangan || a.nama || "").toLowerCase().includes(search.toLowerCase())) ||
    ((String(a.lantai || a.deskripsi || "")).includes(search.toLowerCase()))
  );

  return (
    <div className="kelola-area-page">
      <AdminSidebar />

      <main className="kelola-area-main">
        {/* TOPBAR */}
        <AdminTopbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Cari area..."
        />

        {/* CONTENT */}
        <section className="content">
          <div className="header">
            <div>
              <h1>Kelola Ruangan</h1>
              <p>Manajemen data ruangan dan lantai</p>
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
                  <th>Nama Ruangan</th>
                  <th>Lantai</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="4" className="empty">
                      Loading...
                    </td>
                  </tr>
                ) : filteredArea.length > 0 ? (
                  filteredArea.map((item) => (
                    <tr key={item.id_ruangan || item.id_area}>
                      <td>{item.nama_ruangan || item.nama}</td>
                      <td>{item.lantai || item.deskripsi || "-"}</td>
                      <td>
                        <span
                          className={`status ${
                            item.status === "aktif"
                              ? "aktif"
                              : "nonaktif"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="aksi">
                        <FiEdit2 className="edit" onClick={() => handleOpenModal(item)} />
                        <FiTrash2
                          className="delete"
                          onClick={() => handleDelete(item)}
                        />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="empty">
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
        title={editingArea ? "Edit Area" : "Tambah Area"}
        icon={editingArea ? <FiEdit2 /> : <FiMapPin />}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        onReset={handleReset}
        saving={saving}
        error={submitError}
      >
        <FormField id="area-nama" label="Nama Ruangan" icon={<FiHome />} required full error={formErrors.nama}>
          <input
            {...fieldA11y("area-nama", formErrors.nama)}
            type="text"
            value={formData.nama}
            onChange={handleChange("nama")}
            placeholder="Contoh: Ruang Rapat, Toilet Lt. 2"
            autoFocus
          />
        </FormField>

        <FormField id="area-lantai" label="Lantai" icon={<FiLayers />} required error={formErrors.lantai}>
          <input
            {...fieldA11y("area-lantai", formErrors.lantai)}
            type="text"
            value={formData.lantai}
            onChange={handleChange("lantai")}
            placeholder="Contoh: 1"
          />
        </FormField>

        <FormField id="area-status" label="Status" icon={<FiToggleRight />} required>
          <select id="area-status" value={formData.status} onChange={handleChange("status")}>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </FormField>
      </FormModal>

      <DeleteConfirmation
        show={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteItem(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Hapus Area"
        message={`Apakah Anda yakin ingin menghapus area "${deleteItem?.nama_ruangan || deleteItem?.nama}"? Tindakan ini tidak dapat dibatalkan.`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
