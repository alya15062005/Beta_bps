import { useEffect, useState } from "react";
import AdminTopbar from "../components/AdminTopbar";
import AdminSidebar from "../components/AdminSidebar";
import DeleteConfirmation from "../components/DeleteConfirmation";
import FormModal, { FormField } from "../components/FormModal";
import { penugasanAPI } from "../service/api";
import { fieldA11y, sanitizePhoneInput, validatePhone } from "../utils/formUtils";
import "./KelolaUser.css";
import { FiEdit2, FiPhone, FiPlus, FiShield, FiToggleRight, FiTrash2, FiUser } from "react-icons/fi";

const EMPTY_SATPAM_FORM = { nama_satpam: "", kontak: "", status: "aktif" };

const toSatpamForm = (item) => ({
  nama_satpam: item.nama_satpam || "",
  kontak: item.kontak || "",
  status: item.status || "aktif",
});

export default function KelolaSatpam() {
  const [satpam, setSatpam] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingSatpam, setEditingSatpam] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formData, setFormData] = useState(EMPTY_SATPAM_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => { fetchSatpam(); }, []);

  const fetchSatpam = async () => {
    setLoading(true);
    try {
      const response = await penugasanAPI.getSatpam();
      setSatpam(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Gagal memuat data satpam");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (item = null) => {
    setEditingSatpam(item);
    setFormData(item ? toSatpamForm(item) : EMPTY_SATPAM_FORM);
    setFormErrors({});
    setSubmitError("");
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingSatpam(null);
    setFormData(EMPTY_SATPAM_FORM);
    setFormErrors({});
    setSubmitError("");
  };

  const handleReset = () => {
    setFormData(editingSatpam ? toSatpamForm(editingSatpam) : EMPTY_SATPAM_FORM);
    setFormErrors({});
    setSubmitError("");
  };

  const handleChange = (field) => (event) => {
    let { value } = event.target;
    if (field === "kontak") value = sanitizePhoneInput(value);
    setFormData((previous) => ({ ...previous, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((previous) => ({ ...previous, [field]: undefined }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const errors = {};
    if (!formData.nama_satpam.trim()) errors.nama_satpam = "Nama satpam wajib diisi";
    const kontakError = validatePhone(formData.kontak);
    if (kontakError) errors.kontak = kontakError;
    setFormErrors(errors);
    setSubmitError("");
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const payload = { nama_satpam: formData.nama_satpam.trim(), kontak: formData.kontak.trim(), status: formData.status };
      if (editingSatpam) {
        const response = await penugasanAPI.updateSatpam(editingSatpam.id_satpam, payload);
        setSatpam((previous) => previous.map((item) => item.id_satpam === editingSatpam.id_satpam ? response.data.data : item));
      } else {
        const response = await penugasanAPI.createSatpam(payload);
        setSatpam((previous) => [...previous, response.data.data]);
      }
      handleCloseModal();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Gagal menyimpan data satpam");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setIsDeleting(true);
    try {
      await penugasanAPI.deleteSatpam(deleteItem.id_satpam);
      setSatpam((previous) => previous.filter((item) => item.id_satpam !== deleteItem.id_satpam));
      setShowDeleteModal(false);
      setDeleteItem(null);
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menghapus data satpam");
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredSatpam = satpam.filter((item) => `${item.nama_satpam} ${item.kontak}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="kelola-user-page">
      <AdminSidebar />
      <main className="kelola-user-main">
        <AdminTopbar searchValue={search} onSearchChange={setSearch} searchPlaceholder="Cari satpam..." />
        <section className="content">
          <div className="header"><div><h1>Kelola Satpam</h1><p>Kelola data petugas keamanan</p></div><button className="btn-add" onClick={() => handleOpenModal()}><FiPlus /> Tambah Data</button></div>
          {error && <div className="error-message" style={{ color: "red", marginBottom: "16px" }}>{error}</div>}
          <div className="table-box">
            <table>
              <thead><tr><th>ID</th><th>Nama Satpam</th><th>Kontak</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan="5" className="empty">Loading...</td></tr> : filteredSatpam.length > 0 ? filteredSatpam.map((item) => (
                  <tr key={item.id_satpam}><td>SAT-{String(item.id_satpam).padStart(3, "0")}</td><td><div className="user-row"><div className="mini-avatar">{item.nama_satpam?.charAt(0)}</div>{item.nama_satpam}</div></td><td>{item.kontak}</td><td><span className={`status ${item.status?.charAt(0).toUpperCase() + item.status?.slice(1)}`}>{item.status}</span></td><td className="aksi"><FiEdit2 onClick={() => handleOpenModal(item)} style={{ color: "#3b82f6", cursor: "pointer" }} /><FiTrash2 onClick={() => { setDeleteItem(item); setShowDeleteModal(true); }} style={{ color: "#ef4444", cursor: "pointer", marginLeft: "12px" }} /></td></tr>
                )) : <tr><td colSpan="5" className="empty">Tidak ada data satpam</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <FormModal
        show={showModal}
        title={editingSatpam ? "Edit Satpam" : "Tambah Satpam"}
        icon={editingSatpam ? <FiEdit2 /> : <FiShield />}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        onReset={handleReset}
        saving={saving}
        error={submitError}
      >
        <FormField id="satpam-nama" label="Nama Satpam" icon={<FiUser />} required full error={formErrors.nama_satpam}>
          <input
            {...fieldA11y("satpam-nama", formErrors.nama_satpam)}
            type="text"
            placeholder="Nama lengkap petugas keamanan"
            value={formData.nama_satpam}
            onChange={handleChange("nama_satpam")}
            autoFocus
          />
        </FormField>

        <FormField id="satpam-kontak" label="No. Kontak" icon={<FiPhone />} required error={formErrors.kontak}>
          <input
            {...fieldA11y("satpam-kontak", formErrors.kontak)}
            type="tel"
            inputMode="tel"
            placeholder="Contoh: 081234567890"
            value={formData.kontak}
            onChange={handleChange("kontak")}
          />
        </FormField>

        <FormField id="satpam-status" label="Status" icon={<FiToggleRight />} required>
          <select id="satpam-status" value={formData.status} onChange={handleChange("status")}>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </FormField>
      </FormModal>
      <DeleteConfirmation show={showDeleteModal} onClose={() => { setShowDeleteModal(false); setDeleteItem(null); }} onConfirm={handleDelete} title="Hapus Satpam" message={`Apakah Anda yakin ingin menghapus satpam "${deleteItem?.nama_satpam}"?`} isDeleting={isDeleting} />
    </div>
  );
}