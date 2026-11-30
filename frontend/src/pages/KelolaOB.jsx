import { useEffect, useState } from "react";
import AdminTopbar from "../components/AdminTopbar";
import AdminSidebar from "../components/AdminSidebar";
import DeleteConfirmation from "../components/DeleteConfirmation";
import FormModal, { FormField } from "../components/FormModal";
import { penugasanAPI } from "../service/api";
import { fieldA11y, sanitizePhoneInput, validatePhone } from "../utils/formUtils";
import "./KelolaOB.css";

import {
  FiEdit2,
  FiPhone,
  FiPlus,
  FiToggleRight,
  FiTrash2,
  FiUser,
  FiUserPlus,
} from "react-icons/fi";

const EMPTY_OB_FORM = { nama: "", kontak: "", status: "aktif" };

export default function KelolaOB() {
  const [obList, setObList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // MODAL
  const [showModal, setShowModal] = useState(false);
  const [editingOB, setEditingOB] = useState(null);

  const [formData, setFormData] = useState({
    nama: "",
    kontak: "",
    status: "aktif",
  });

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formErrors, setFormErrors] = useState({});

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchOB();
  }, []);

  const normalizeOB = (item) => ({
    id_ob: item.id_ob,
    nama: item.nama || item.nama_ob || "",
    kontak: item.kontak || "",
    status: item.status || "aktif",
  });

  const fetchOB = async () => {
    try {
      setLoading(true);
      const response = await penugasanAPI.getOB();
      const data = response?.data?.data || [];
      setObList(data.map(normalizeOB));
    } catch (err) {
      console.error("Gagal memuat OB:", err);
      setObList([]);
    } finally {
      setLoading(false);
    }
  };

  const toOBForm = (item) => ({
    nama: item.nama,
    kontak: item.kontak,
    status: item.status,
  });

  const handleOpenModal = (item = null) => {
    setEditingOB(item);
    setFormData(item ? toOBForm(item) : EMPTY_OB_FORM);
    setShowModal(true);
    setFormError("");
    setFormErrors({});
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingOB(null);
    setFormData(EMPTY_OB_FORM);
    setFormErrors({});
  };

  const handleReset = () => {
    setFormData(editingOB ? toOBForm(editingOB) : EMPTY_OB_FORM);
    setFormError("");
    setFormErrors({});
  };

  const handleChange = (field) => (e) => {
    let { value } = e.target;
    if (field === "kontak") value = sanitizePhoneInput(value);
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = {};
    const namaBaru = formData.nama.trim().toLowerCase();

    if (!namaBaru) {
      errors.nama = "Nama OB wajib diisi";
    } else if (
      obList.some((t) => {
        if (editingOB && t.id_ob === editingOB.id_ob) return false;
        return (t.nama || "").trim().toLowerCase() === namaBaru;
      })
    ) {
      errors.nama = "Nama OB sudah tersedia";
    }

    const kontakError = validatePhone(formData.kontak);
    if (kontakError) errors.kontak = kontakError;

    setFormErrors(errors);
    setFormError("");
    if (Object.keys(errors).length > 0) return;
    setSaving(true);

    try {
      if (editingOB) {
        const response = await penugasanAPI.updateOB(editingOB.id_ob, {
          nama_ob: formData.nama,
          kontak: formData.kontak,
          status: formData.status,
        });

        const updatedOB = normalizeOB(response.data.data);
        setObList((prev) =>
          prev.map((it) =>
            it.id_ob === editingOB.id_ob ? updatedOB : it
          )
        );
      } else {
        const response = await penugasanAPI.createOB({
          nama_ob: formData.nama,
          kontak: formData.kontak,
          status: formData.status,
        });

        const newOB = normalizeOB(response.data.data);
        setObList((prev) => [...prev, newOB]);
      }

      handleCloseModal();
    } catch (err) {
      console.error("Gagal menyimpan OB:", err);
      setFormError(err.response?.data?.message || "Gagal menyimpan data OB");
    } finally {
      setSaving(false);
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
      await penugasanAPI.deleteOB(deleteItem.id_ob);
      setObList((prev) =>
        prev.filter((it) => it.id_ob !== deleteItem.id_ob)
      );
      setDeleteItem(null);
      setShowDeleteModal(false);
    } catch (err) {
      console.error("Gagal menghapus OB:", err);
      alert(err.response?.data?.message || "Gagal menghapus data OB");
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredData = obList.filter((item) =>
    item.nama.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="kelola-ob-page">
      <AdminSidebar />

      <main className="kelola-ob-main">
        {/* TOPBAR */}
        <AdminTopbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Cari petugas..."
        />

        {/* CONTENT */}
        <section className="ob-content">
          <div className="ob-header">
            <div>
              <h1>Kelola OB</h1>
              <p>Kelola data petugas kebersihan</p>
            </div>

            <button className="btn-add" onClick={() => handleOpenModal()}>
              <FiPlus />
              Tambah Data
            </button>
          </div>

          {/* TABLE */}
          <div className="ob-table-box">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama Petugas</th>
                  <th>Kontak</th>
                  <th>Status</th>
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
                ) : filteredData.length > 0 ? (
                  filteredData.map((item, index) => (
                    <tr key={item.id_ob}>
                      <td>
                        OB-{String(index + 1).padStart(3, "0")}
                      </td>

                      <td>{item.nama}</td>

                      <td>{item.kontak}</td>

                      <td>
                        <span
                          className={`status-ob ${
                            item.status === "aktif"
                              ? "aktif"
                              : "nonaktif"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="aksi-ob">
                        <FiEdit2
                          className="edit"
                          onClick={() => handleOpenModal(item)}
                        />

                        <FiTrash2
                          className="delete"
                          onClick={() => handleDelete(item)}
                        />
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
        title={editingOB ? "Edit Petugas OB" : "Tambah Petugas OB"}
        icon={editingOB ? <FiEdit2 /> : <FiUserPlus />}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        onReset={handleReset}
        saving={saving}
        error={formError}
      >
        <FormField id="ob-nama" label="Nama OB" icon={<FiUser />} required full error={formErrors.nama}>
          <input
            {...fieldA11y("ob-nama", formErrors.nama)}
            type="text"
            placeholder="Nama lengkap petugas"
            value={formData.nama}
            onChange={handleChange("nama")}
            autoFocus
          />
        </FormField>

        <FormField id="ob-kontak" label="No. Kontak" icon={<FiPhone />} required error={formErrors.kontak}>
          <input
            {...fieldA11y("ob-kontak", formErrors.kontak)}
            type="tel"
            inputMode="tel"
            placeholder="Contoh: 081234567890"
            value={formData.kontak}
            onChange={handleChange("kontak")}
          />
        </FormField>

        <FormField id="ob-status" label="Status" icon={<FiToggleRight />} required>
          <select id="ob-status" value={formData.status} onChange={handleChange("status")}>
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
        title="Hapus Petugas OB"
        message={`Apakah Anda yakin ingin menghapus petugas "${deleteItem?.nama}"?`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
