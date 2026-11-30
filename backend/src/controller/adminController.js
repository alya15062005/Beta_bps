import bcrypt from "bcrypt";
import { findAllArea } from "../models/areaModel.js";
import { findAllPenugasan } from "../models/penugasanModel.js";
import { countActiveAdmins, createUser, deleteUser, findUserById, getAllUsers, updateUser } from "../models/userModel.js";

export const getAllUsersAdmin = async (req, res) => {
  try {
    const users = await getAllUsers();
    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error("Error getting all users:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    console.log("🔍 [getDashboardStats] Mengambil data...");
    
    console.log("📊 Mengambil semua users...");
    const users = await getAllUsers();
    console.log(`✅ Users berhasil diambil: ${users.length} users`);
    
    console.log("📊 Mengambil semua penugasan...");
    const penugasan = await findAllPenugasan();
    console.log(`✅ Penugasan berhasil diambil: ${penugasan.length} penugasan`);
    
    console.log("📊 Mengambil semua area...");
    const area = await findAllArea();
    console.log(`✅ Area berhasil diambil: ${area.length} area`);

    const response = {
      success: true,
      data: {
        totalUser: users.length,
        totalTugas: penugasan.length,
        totalArea: area.length,
      }
    };
    console.log("✅ [getDashboardStats] Response:", response);
    res.json(response);
  } catch (error) {
    console.error("❌ [getDashboardStats] Error:", error.message);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error mengambil statistik dashboard",
      error: error.message,
      details: error.stack
    });
  }
};

const cleanText = (value) => (typeof value === "string" ? value.trim() : "");

// Ubah nomor WhatsApp ke format 62xxxxxxxxxx agar seragam dan bisa dipakai di wa.me.
const normalizeWhatsapp = (value) => {
  const digits = cleanText(value).replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
};

// Validasi NIP & WhatsApp. Mengembalikan pesan error atau null.
const validateProfileFields = ({ nip, no_whatsapp }) => {
  if (nip && !/^\d{8,20}$/.test(nip)) {
    return "NIP hanya boleh berisi angka (8-20 digit)";
  }
  if (no_whatsapp && !/^62\d{8,13}$/.test(no_whatsapp)) {
    return "Nomor WhatsApp tidak valid";
  }
  return null;
};

const duplicateUserResponse = (res, error) => {
  if (error?.code === "ER_DUP_ENTRY") {
    res.status(409).json({
      success: false,
      message: "Username sudah digunakan, silakan pilih username lain"
    });
    return true;
  }
  return false;
};

export const createUserAdmin = async (req, res) => {
  try {
    const { role, status, password } = req.body;
    const nama_lengkap = cleanText(req.body.nama_lengkap);
    const email = cleanText(req.body.email);
    const nip = cleanText(req.body.nip);
    const no_whatsapp = normalizeWhatsapp(req.body.no_whatsapp);

    if (!email || !password || !nama_lengkap) {
      return res.status(400).json({
        success: false,
        message: "Nama lengkap, email, dan password wajib diisi"
      });
    }

    const profileError = validateProfileFields({ nip, no_whatsapp });
    if (profileError) {
      return res.status(400).json({ success: false, message: profileError });
    }

    const username = cleanText(req.body.username) || email;
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await createUser(
      username,
      hashedPassword,
      nama_lengkap,
      role || "user",
      status || "nonaktif",
      email,
      nip || null,
      no_whatsapp || null
    );

    res.status(201).json({
      success: true,
      data: newUser
    });
  } catch (error) {
    console.error("Error creating user:", error);
    if (duplicateUserResponse(res, error)) return;
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const updateUserAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama_lengkap, email, role, status, password } = req.body;

    const existingUser = await findUserById(id);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan"
      });
    }

    // Cek jika user adalah admin dan status diubah ke nonaktif
    if (existingUser.role === "admin" && status === "nonaktif") {
      const activeAdminCount = await countActiveAdmins();
      if (activeAdminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "Tidak bisa menonaktifkan admin ini. Minimal harus ada 1 admin yang aktif!"
        });
      }
    }

    const updateData = {
      nama_lengkap,
      role,
      status
    };
    if (email?.trim()) {
      updateData.email = email.trim();
    }
    // Username diisi terpisah; jika kosong tetap mengikuti email seperti sebelumnya.
    const username = cleanText(req.body.username);
    if (username) {
      updateData.username = username;
    } else if (updateData.email) {
      updateData.username = updateData.email;
    }

    if (req.body.nip !== undefined) {
      updateData.nip = cleanText(req.body.nip) || null;
    }
    if (req.body.no_whatsapp !== undefined) {
      updateData.no_whatsapp = normalizeWhatsapp(req.body.no_whatsapp) || null;
    }
    const profileError = validateProfileFields({
      nip: updateData.nip,
      no_whatsapp: updateData.no_whatsapp,
    });
    if (profileError) {
      return res.status(400).json({ success: false, message: profileError });
    }

    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const updatedUser = await updateUser(id, updateData);
    res.json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    console.error("Error updating user:", error);
    if (duplicateUserResponse(res, error)) return;
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const deleteUserAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const existingUser = await findUserById(id);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan"
      });
    }

    // Cek jika user adalah admin dan masih aktif
    if (existingUser.role === "admin" && existingUser.status !== "nonaktif") {
      const activeAdminCount = await countActiveAdmins();
      if (activeAdminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "Tidak bisa menghapus admin ini. Minimal harus ada 1 admin yang aktif!"
        });
      }
    }

    await deleteUser(id);
    res.json({
      success: true,
      message: "User berhasil dihapus"
    });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};