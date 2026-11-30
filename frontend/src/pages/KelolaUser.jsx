import { useEffect, useState } from "react";
import AdminTopbar from "../components/AdminTopbar";
import AdminSidebar from "../components/AdminSidebar";
import DeleteConfirmation from "../components/DeleteConfirmation";
import FormModal, { FormField } from "../components/FormModal";
import { adminAPI } from "../service/api";
import { fieldA11y } from "../utils/formUtils";
import "./KelolaUser.css";

import {
    FiAtSign,
    FiCreditCard,
    FiEdit2,
    FiEye,
    FiEyeOff,
    FiLock,
    FiMail,
    FiPlus,
    FiShield,
    FiToggleRight,
    FiTrash2,
    FiUser,
    FiUserPlus,
    FiX,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";

const EMPTY_FORM = {
  nama_lengkap: "",
  nip: "",
  email: "",
  no_whatsapp: "",
  username: "",
  password: "",
  role: "user",
  status: "aktif",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Nomor disimpan sebagai 62xxxx; di form ditampilkan sebagai 08xxxx agar lebih familiar.
const toLocalWhatsapp = (value) => {
  if (!value) return "";
  return value.startsWith("62") ? `0${value.slice(2)}` : value;
};

const formatWhatsapp = (value) => {
  const local = toLocalWhatsapp(value);
  return local.replace(/(\d{4})(?=\d)/g, "$1-");
};

const toFormData = (user) => ({
  nama_lengkap: user.nama_lengkap || "",
  nip: user.nip || "",
  email: user.email || "",
  no_whatsapp: toLocalWhatsapp(user.no_whatsapp),
  // Username lama yang sama dengan email dibiarkan apa adanya.
  username: user.username || "",
  password: "",
  role: user.role || "user",
  status: user.status || "aktif",
});

const validateForm = (data, isEdit) => {
  const errors = {};

  if (!data.nama_lengkap.trim()) errors.nama_lengkap = "Nama lengkap wajib diisi";

  if (!data.nip.trim()) {
    errors.nip = "NIP wajib diisi";
  } else if (!/^\d{8,20}$/.test(data.nip.trim())) {
    errors.nip = "NIP hanya angka, 8-20 digit";
  }

  if (!data.email.trim()) {
    errors.email = "Email wajib diisi";
  } else if (!EMAIL_PATTERN.test(data.email.trim())) {
    errors.email = "Format email tidak valid";
  }

  const waDigits = data.no_whatsapp.replace(/\D/g, "");
  if (!waDigits) {
    errors.no_whatsapp = "No. WhatsApp wajib diisi";
  } else if (waDigits.length < 10 || waDigits.length > 15) {
    errors.no_whatsapp = "No. WhatsApp harus 10-15 digit";
  }

  if (!data.username.trim()) {
    errors.username = "Username wajib diisi";
  } else if (/\s/.test(data.username.trim())) {
    errors.username = "Username tidak boleh mengandung spasi";
  }

  if (!isEdit && !data.password) {
    errors.password = "Password wajib diisi";
  } else if (data.password && data.password.length < 6) {
    errors.password = "Password minimal 6 karakter";
  }

  return errors;
};

export default function KelolaUser() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState(EMPTY_FORM);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await adminAPI.getAllUsers();
      setUsers(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Gagal memuat daftar user");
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
      await adminAPI.deleteUser(deleteItem.id_user);
      setUsers((prev) => prev.filter((u) => u.id_user !== deleteItem.id_user));
      setShowDeleteModal(false);
      setDeleteItem(null);
    } catch (err) {
      setShowDeleteModal(false);
      setDeleteItem(null);
      setError(err.response?.data?.message || "Gagal menghapus user");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenModal = (user = null) => {
    setEditingUser(user);
    setFormData(user ? toFormData(user) : EMPTY_FORM);
    setFormErrors({});
    setSubmitError("");
    setShowPassword(false);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormData(EMPTY_FORM);
    setFormErrors({});
    setSubmitError("");
  };

  const handleReset = () => {
    setFormData(editingUser ? toFormData(editingUser) : EMPTY_FORM);
    setFormErrors({});
    setSubmitError("");
  };

  const handleChange = (field) => (e) => {
    let { value } = e.target;
    if (field === "nip") value = value.replace(/\D/g, "");
    if (field === "no_whatsapp") value = value.replace(/[^\d+\-\s]/g, "");

    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = validateForm(formData, Boolean(editingUser));
    setFormErrors(errors);
    setSubmitError("");
    if (Object.keys(errors).length > 0) return;

    setSaving(true);

    const payload = {
      nama_lengkap: formData.nama_lengkap.trim(),
      nip: formData.nip.trim(),
      email: formData.email.trim(),
      no_whatsapp: formData.no_whatsapp,
      username: formData.username.trim(),
      role: formData.role,
      status: formData.status,
    };
    if (formData.password) {
      payload.password = formData.password;
    }

    try {
      if (editingUser) {
        const response = await adminAPI.updateUser(editingUser.id_user, payload);
        const updatedUser = response.data.data;

        setUsers((prev) =>
          prev.map((u) =>
            u.id_user === editingUser.id_user ? { ...u, ...updatedUser } : u
          )
        );
      } else {
        const response = await adminAPI.createUser(payload);
        const createdUser = response.data.data;
        setUsers((prev) => [...prev, createdUser]);
      }

      handleCloseModal();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Gagal menyimpan user");
    } finally {
      setSaving(false);
    }
  };

  const keyword = search.toLowerCase();
  const filteredUser = users.filter((u) =>
    [u.nama_lengkap, u.email, u.username, u.nip, u.no_whatsapp, toLocalWhatsapp(u.no_whatsapp)]
      .some((value) => value?.toLowerCase().includes(keyword))
  );

  const inputProps = (field) => ({
    ...fieldA11y(`user-${field}`, formErrors[field]),
    value: formData[field],
    onChange: handleChange(field),
  });

  return (
    <div className="kelola-user-page">
      <AdminSidebar />

      <main className="kelola-user-main">
        {/* TOPBAR */}
        <AdminTopbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Cari nama, NIP, email..."
        />

        {/* CONTENT */}
        <section className="content">
          <div className="header">
            <div>
              <h1>Kelola Pengguna</h1>
              <p>Manajemen data pengguna sistem</p>
            </div>

            <button className="btn-add" onClick={() => handleOpenModal()}>
              <FiPlus /> Tambah Data
            </button>
          </div>

          {error && (
            <div className="user-alert" role="alert">
              <span>{error}</span>
              <FiX className="user-alert-close" onClick={() => setError(null)} />
            </div>
          )}

          {/* TABLE */}
          <div className="table-box">
            <table>
              <thead>
                <tr>
                  <th>Pengguna</th>
                  <th>Username</th>
                  <th>Kontak</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="empty">Loading...</td>
                  </tr>
                ) : filteredUser.length > 0 ? (
                  filteredUser.map((item) => (
                    <tr key={item.id_user}>
                      <td>
                        <div className="user-row">
                          <div className="mini-avatar">
                            {item.nama_lengkap.charAt(0)}
                          </div>
                          <div className="user-identity">
                            <span className="user-name">{item.nama_lengkap}</span>
                            <span className="user-nip">
                              {item.nip ? `NIP ${item.nip}` : "NIP belum diisi"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="user-username">{item.username}</td>

                      <td>
                        <div className="user-contact">
                          <span><FiMail /> {item.email || "-"}</span>
                          {item.no_whatsapp ? (
                            <a
                              href={`https://wa.me/${item.no_whatsapp}`}
                              target="_blank"
                              rel="noreferrer"
                              className="user-wa"
                            >
                              <FaWhatsapp /> {formatWhatsapp(item.no_whatsapp)}
                            </a>
                          ) : (
                            <span className="user-muted"><FaWhatsapp /> -</span>
                          )}
                        </div>
                      </td>

                      <td>
                        <span className={`role ${item.role?.charAt(0).toUpperCase() + item.role?.slice(1)}`}>
                          {item.role}
                        </span>
                      </td>

                      <td>
                        <span className={`status ${item.status?.charAt(0).toUpperCase() + item.status?.slice(1)}`}>
                          {item.status}
                        </span>
                      </td>

                      <td className="aksi">
                        <button
                          type="button"
                          className="icon-btn edit"
                          onClick={() => handleOpenModal(item)}
                          aria-label={`Edit ${item.nama_lengkap}`}
                          title="Edit"
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          type="button"
                          className="icon-btn delete"
                          onClick={() => handleDelete(item)}
                          aria-label={`Hapus ${item.nama_lengkap}`}
                          title="Hapus"
                        >
                          <FiTrash2 />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="empty">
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
        title={editingUser ? "Edit Pengguna" : "Tambah Pengguna"}
        icon={editingUser ? <FiEdit2 /> : <FiUserPlus />}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        onReset={handleReset}
        saving={saving}
        error={submitError}
      >
        <FormField id="user-nama_lengkap" label="Nama Lengkap" icon={<FiUser />} required error={formErrors.nama_lengkap}>
          <input {...inputProps("nama_lengkap")} placeholder="Nama lengkap pegawai" autoFocus />
        </FormField>

        <FormField id="user-nip" label="NIP" icon={<FiCreditCard />} required error={formErrors.nip}>
          <input {...inputProps("nip")} placeholder="Nomor Induk Pegawai" inputMode="numeric" maxLength={20} />
        </FormField>

        <FormField id="user-email" label="Email" icon={<FiMail />} required error={formErrors.email}>
          <input {...inputProps("email")} type="email" placeholder="email@example.com" autoComplete="off" />
        </FormField>

        <FormField id="user-no_whatsapp" label="No. WhatsApp" icon={<FaWhatsapp />} required error={formErrors.no_whatsapp}>
          <input {...inputProps("no_whatsapp")} type="tel" placeholder="Contoh: 081234567890" inputMode="tel" />
        </FormField>

        <FormField id="user-username" label="Username" icon={<FiAtSign />} required error={formErrors.username}>
          <input {...inputProps("username")} placeholder="Username untuk login" autoComplete="off" />
        </FormField>

        <FormField
          id="user-password"
          label="Password"
          icon={<FiLock />}
          required={!editingUser}
          error={formErrors.password}
          hint={editingUser ? "Kosongkan jika tidak ingin mengganti" : undefined}
        >
          <div className="fm-input-group">
            <input
              {...inputProps("password")}
              type={showPassword ? "text" : "password"}
              placeholder="Minimal 6 karakter"
              autoComplete="new-password"
            />
            <button
              type="button"
              className="fm-input-btn"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            >
              {showPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
        </FormField>

        <FormField id="user-role" label="Role" icon={<FiShield />} required>
          <select {...inputProps("role")}>
            <option value="admin">Admin</option>
            <option value="user">User</option>
          </select>
        </FormField>

        <FormField id="user-status" label="Status" icon={<FiToggleRight />} required>
          <select {...inputProps("status")}>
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
        title="Hapus User"
        message={`Apakah Anda yakin ingin menghapus user "${deleteItem?.nama_lengkap}"? Tindakan ini tidak dapat dibatalkan.`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
