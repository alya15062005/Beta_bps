import { useEffect, useState } from "react";
import AdminTopbar from "../components/AdminTopbar";
import AdminSidebar from "../components/AdminSidebar";
import DeleteConfirmation from "../components/DeleteConfirmation";
import FormModal, { FormField } from "../components/FormModal";
import { tugasAPI } from "../service/api";
import { fieldA11y } from "../utils/formUtils";
import "./KelolaTugas.css";

import {
    FiAlignLeft,
    FiClipboard,
    FiEdit2,
    FiFolder,
    FiPlus,
    FiToggleRight,
    FiTrash2,
    FiType,
} from "react-icons/fi";

const EMPTY_TUGAS_FORM = {
  nama_tugas: "",
  deskripsi: "",
  kategori: "Pembersihan",
  status: "aktif",
};

const toTugasForm = (item) => ({
  nama_tugas: item.nama_tugas,
  deskripsi: item.deskripsi ?? "",
  kategori: item.kategori || "Pembersihan",
  status: item.status || "aktif",
});

export default function KelolaTugas() {
  const [tugas, setTugas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingTugas, setEditingTugas] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState(EMPTY_TUGAS_FORM);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    fetchTugas();
  }, []);

  const fetchTugas = async () => {
    try {
      setLoading(true);

      const res = await tugasAPI.getAll();

      if (res.data.success) {
        setTugas(res.data.data);
      }
    } catch (err) {
      console.log(err);
      alert("Terjadi kesalahan");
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
      await tugasAPI.delete(deleteItem.id_tugas);
      await fetchTugas();
      setShowDeleteModal(false);
      setDeleteItem(null);
    } catch (err) {
      console.log(err);
      alert("Gagal menghapus tugas. Silakan coba lagi.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenModal = (item = null) => {
    setEditingTugas(item);
    setFormData(item ? toTugasForm(item) : EMPTY_TUGAS_FORM);
    setShowModal(true);
    setFormError("");
    setSubmitError("");
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleReset = () => {
    setFormData(editingTugas ? toTugasForm(editingTugas) : EMPTY_TUGAS_FORM);
    setFormError("");
    setSubmitError("");
  };

  const handleChange = (field) => (e) => {
    const { value } = e.target;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === "nama_tugas" && formError) setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!formData.nama_tugas.trim()) {
      setFormError("Nama tugas wajib diisi");
      return;
    }

    // Cek duplikat nama tugas (case-insensitive)
    const namaBaru = formData.nama_tugas.trim().toLowerCase();
    const duplicate = tugas.some((t) => {
      if (editingTugas && t.id_tugas === editingTugas.id_tugas) return false; // ignore current when editing
      return (t.nama_tugas || "").trim().toLowerCase() === namaBaru;
    });

    if (duplicate) {
      setFormError("Tugas sudah tersedia");
      return;
    }

    setFormError("");
    try {
      setSaving(true);

      if (editingTugas) {
        await tugasAPI.update(editingTugas.id_tugas, formData);
      } else {
        await tugasAPI.create(formData);
      }

      handleCloseModal();
      await fetchTugas();
    } catch (err) {
      console.log(err);
      setSubmitError(err.response?.data?.message || "Gagal menyimpan tugas. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const filteredTugas = tugas.filter((item) =>
    (item.nama_tugas || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="kelola-tugas-page">
      <AdminSidebar />

      <main className="kelola-tugas-main">
        {/* TOPBAR */}
        <AdminTopbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Cari tugas..."
        />

        {/* CONTENT */}
        <section className="content">
          <div className="header">
            <div>
              <h1>Kelola Tugas</h1>
              <p>Manajemen data tugas kebersihan</p>
            </div>

            <button
              className="btn-add"
              onClick={() => handleOpenModal()}
            >
              <FiPlus />
              Tambah Data
            </button>
          </div>

          {/* TABLE */}
          <div className="table-box">
            <table>
              <thead>
                <tr>
                  <th>Nama Tugas</th>
                  <th>Deskripsi</th>
                  <th>Kategori</th>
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
                ) : filteredTugas.length > 0 ? (
                  filteredTugas.map((item) => (
                    <tr key={item.id_tugas}>
                      <td>{item.nama_tugas}</td>

                      <td>{item.deskripsi}</td>

                      <td>
                        <span className="kategori-badge">
                          {item.kategori}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`status-badge ${
                            item.status?.toLowerCase() === "aktif"
                              ? "aktif"
                              : "nonaktif"
                          }`}
                        >
                          {item.status
                            ? item.status.charAt(0).toUpperCase() + item.status.slice(1)
                            : "-"}
                        </span>
                      </td>

                      <td className="aksi">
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
        title={editingTugas ? "Edit Tugas" : "Tambah Tugas"}
        icon={editingTugas ? <FiEdit2 /> : <FiClipboard />}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        onReset={handleReset}
        saving={saving}
        error={submitError}
      >
        <FormField id="tugas-nama" label="Nama Tugas" icon={<FiType />} required full error={formError}>
          <input
            {...fieldA11y("tugas-nama", formError)}
            type="text"
            placeholder="Contoh: Menyapu lantai, Mengepel toilet"
            value={formData.nama_tugas}
            onChange={handleChange("nama_tugas")}
            autoFocus
          />
        </FormField>

        <FormField id="tugas-deskripsi" label="Deskripsi" icon={<FiAlignLeft />} full hint="Opsional, jelaskan detail pekerjaan">
          <textarea
            id="tugas-deskripsi"
            rows="3"
            placeholder="Detail atau langkah pengerjaan tugas"
            value={formData.deskripsi}
            onChange={handleChange("deskripsi")}
          />
        </FormField>

        <FormField id="tugas-kategori" label="Kategori" icon={<FiFolder />} required>
          <select id="tugas-kategori" value={formData.kategori} onChange={handleChange("kategori")}>
            <option>Pembersihan</option>
            <option>Sanitasi</option>
            <option>Pengumpulan Sampah</option>
          </select>
        </FormField>

        <FormField id="tugas-status" label="Status" icon={<FiToggleRight />} required>
          <select id="tugas-status" value={formData.status} onChange={handleChange("status")}>
            <option value="aktif">Aktif</option>
            <option value="non-aktif">Nonaktif</option>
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
        title="Hapus Tugas"
        message={`Apakah Anda yakin ingin menghapus tugas "${deleteItem?.nama_tugas}"? Tindakan ini tidak dapat dibatalkan.`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
