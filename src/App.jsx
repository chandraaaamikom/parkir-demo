"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Car,
  CheckCircle,
  CreditCard,
  Database,
  Download,
  FileText,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  X,
} from "lucide-react";

const MEMBERS = [
  { id: "MBR-001", nama: "Chandra Pratama", rfid: "RFID-KTM-3308", plat: "AB 3308 CP", jenis: "Motor" },
  { id: "MBR-002", nama: "Hafizh Carnel", rfid: "RFID-KTM-3288", plat: "AB 3288 HC", jenis: "Motor" },
  { id: "MBR-003", nama: "Gagah Ahmad", rfid: "RFID-KTM-3289", plat: "AB 3289 GA", jenis: "Mobil" },
];

const PETUGAS = [
  { id: "PTG-001", username: "admin", password: "admin123", nama: "Admin Shift Pagi", role: "Admin", shift: "Pagi" },
  { id: "PTG-002", username: "kasir", password: "kasir123", nama: "Kasir Shift Siang", role: "Kasir", shift: "Siang" },
];

const INITIAL_SLOTS = [
  { kode: "A1", zona: "A", lantai: "Lantai 1", jenis: "Motor", tarifPerJam: 2000, status: "Kosong" },
  { kode: "A2", zona: "A", lantai: "Lantai 1", jenis: "Motor", tarifPerJam: 2000, status: "Kosong" },
  { kode: "A3", zona: "A", lantai: "Lantai 1", jenis: "Motor", tarifPerJam: 2000, status: "Kosong" },
  { kode: "A4", zona: "A", lantai: "Lantai 1", jenis: "Motor", tarifPerJam: 2000, status: "Kosong" },
  { kode: "B1", zona: "B", lantai: "Lantai 2", jenis: "Mobil", tarifPerJam: 3000, status: "Kosong" },
  { kode: "B2", zona: "B", lantai: "Lantai 2", jenis: "Mobil", tarifPerJam: 3000, status: "Kosong" },
  { kode: "B3", zona: "B", lantai: "Lantai 2", jenis: "Mobil", tarifPerJam: 3000, status: "Kosong" },
  { kode: "B4", zona: "B", lantai: "Lantai 2", jenis: "Mobil", tarifPerJam: 3000, status: "Kosong" },
];

const DENDA_TIKET_HILANG = 50000;
const GRACE_PERIOD_MENIT = 15;

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function currentTime() {
  return new Date().toTimeString().slice(0, 5);
}

function makeDate(tanggal, waktu) {
  return new Date(`${tanggal}T${waktu || "00:00"}:00`);
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function normalizePlat(value) {
  return value.trim().replace(/\s+/g, " ").toUpperCase();
}

function formatRupiah(value) {
  return "Rp" + Math.round(value || 0).toLocaleString("id-ID");
}

function formatTanggal(tanggal) {
  if (!tanggal) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${tanggal}T00:00:00`));
}

function formatDateTime(date) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function hitungDurasiJam(waktuAwal, waktuAkhir) {
  return Math.max(waktuAkhir.getTime() - waktuAwal.getTime(), 0) / (1000 * 60 * 60);
}

function formatDurasi(jam) {
  if (jam === null || jam === undefined) return "-";
  const totalMenit = Math.max(0, Math.round(jam * 60));
  const h = Math.floor(totalMenit / 60);
  const m = totalMenit % 60;
  if (h === 0) return `${m} menit`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} menit`;
}

function Badge({ children, tone = "gray" }) {
  const tones = {
    gray: "bg-slate-100 text-slate-600 border-slate-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    dark: "bg-slate-900 text-white border-slate-900",
  };

  return (
    <span className={`inline-flex items-center rounded border px-2 py-1 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

function PlatBadge({ plat }) {
  return (
    <span className="inline-block rounded border-2 border-slate-800 bg-white px-2 py-0.5 font-mono text-sm font-bold tracking-wider text-slate-800">
      {plat}
    </span>
  );
}

function SummaryCard({ label, value, helper }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <p className="mb-1 text-xs text-slate-500">{label}</p>
      <p className="text-xl font-semibold text-slate-900">{value}</p>
      {helper && <p className="mt-1 text-xs text-slate-400">{helper}</p>}
    </div>
  );
}

function InfoBox({ title, children, icon: Icon }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="mb-1 flex items-center gap-2">
        {Icon && <Icon className="h-4 w-4 text-slate-500" />}
        <p className="text-sm font-medium text-slate-800">{title}</p>
      </div>
      <div className="text-xs leading-relaxed text-slate-500">{children}</div>
    </div>
  );
}

function countBy(items, getter) {
  return items.reduce((acc, item) => {
    const key = getter(item) || "-";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

export default function SistemParkirDemo() {
  const [petugas, setPetugas] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: "admin", password: "admin123" });

  const [activeTab, setActiveTab] = useState("masuk");
  const [slots, setSlots] = useState(INITIAL_SLOTS);
  const [transactions, setTransactions] = useState([]);
  const [counter, setCounter] = useState(231);

  const [entryForm, setEntryForm] = useState({
    userType: "Pengunjung Umum",
    plat: "",
    rfid: "",
    nama: "",
    jenis: "Motor",
    gerbangMasuk: "Gerbang Masuk A",
    tanggalMasuk: todayDate(),
    waktuMasuk: currentTime(),
    kodeSlot: "",
    validasiManual: false,
    catatanManual: "",
  });

  const [paymentForm, setPaymentForm] = useState({
    metode: "QRIS",
    tiketHilang: false,
    catatan: "",
  });

  const [exitForm, setExitForm] = useState({
    cari: "",
    platKeluar: "",
    validasiManual: false,
    catatan: "",
  });

  const [reportFilter, setReportFilter] = useState({
    tanggalAwal: "",
    tanggalAkhir: "",
    jenis: "Semua",
    statusBayar: "Semua",
    metode: "Semua",
  });

  const [message, setMessage] = useState({ type: "", text: "" });

  const activeTransactions = transactions.filter((trx) => trx.statusTransaksi === "Aktif");
  const slotKosong = slots.filter((slot) => slot.status === "Kosong");
  const slotKosongSesuaiJenis = slots.filter((slot) => slot.status === "Kosong" && slot.jenis === entryForm.jenis);

  const memberFound = useMemo(() => {
    return MEMBERS.find((member) => member.rfid.toLowerCase() === entryForm.rfid.trim().toLowerCase());
  }, [entryForm.rfid]);

  const zonaRekomendasi = useMemo(() => {
    const group = {};

    slots.forEach((slot) => {
      const key = `${slot.lantai} - Zona ${slot.zona} (${slot.jenis})`;
      if (!group[key]) group[key] = { label: key, total: 0, kosong: 0 };
      group[key].total += 1;
      if (slot.status === "Kosong") group[key].kosong += 1;
    });

    return Object.values(group);
  }, [slots]);

  const filteredReport = useMemo(() => {
    return transactions.filter((trx) => {
      const tanggalOk =
        (!reportFilter.tanggalAwal || trx.tanggalMasuk >= reportFilter.tanggalAwal) &&
        (!reportFilter.tanggalAkhir || trx.tanggalMasuk <= reportFilter.tanggalAkhir);

      const jenisOk = reportFilter.jenis === "Semua" || trx.jenis === reportFilter.jenis;
      const statusOk = reportFilter.statusBayar === "Semua" || trx.statusPembayaran === reportFilter.statusBayar;
      const metodeOk = reportFilter.metode === "Semua" || trx.metodePembayaran === reportFilter.metode;

      return tanggalOk && jenisOk && statusOk && metodeOk;
    });
  }, [transactions, reportFilter]);

  const reportSummary = useMemo(() => {
    const selesai = filteredReport.filter((trx) => trx.statusTransaksi === "Selesai");
    const lunas = filteredReport.filter((trx) => trx.statusPembayaran === "Lunas");

    return {
      kendaraanMasuk: filteredReport.length,
      kendaraanKeluar: selesai.length,
      sedangParkir: filteredReport.filter((trx) => trx.statusTransaksi === "Aktif").length,
      totalPendapatan: lunas.reduce((sum, trx) => sum + (trx.totalBayar || 0), 0),
      totalDenda: lunas.reduce((sum, trx) => sum + (trx.denda || 0), 0),
      validManual: filteredReport.filter((trx) => trx.statusValidasi.includes("Manual")).length,
      rekapJenis: countBy(filteredReport, (trx) => trx.jenis),
      rekapMetode: countBy(lunas, (trx) => trx.metodePembayaran),
      rekapShift: countBy(filteredReport, (trx) => trx.shiftPetugas),
    };
  }, [filteredReport]);

  const nextTransactionId = `TR-${String(counter).padStart(4, "0")}`;
  const nextTicketCode = `QR-${String(counter).padStart(5, "0")}`;

  const tabs = [
    { key: "masuk", label: "Kendaraan Masuk", icon: Car },
    { key: "slot", label: "Slot Parkir", icon: MapPin },
    { key: "bayar", label: "Pembayaran", icon: CreditCard },
    { key: "keluar", label: "Kendaraan Keluar", icon: LogOut },
    { key: "laporan", label: "Laporan Keuangan", icon: FileText },
  ];

  function setSuccess(text) {
    setMessage({ type: "success", text });
  }

  function setError(text) {
    setMessage({ type: "error", text });
  }

  function clearMessage() {
    setMessage({ type: "", text: "" });
  }

  function updateEntry(field, value) {
    setEntryForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateReport(field, value) {
    setReportFilter((prev) => ({ ...prev, [field]: value }));
  }

  function handleLogin(e) {
    e.preventDefault();

    const found = PETUGAS.find(
      (item) => item.username === loginForm.username.trim() && item.password === loginForm.password
    );

    if (!found) {
      setError("Login gagal. Username atau password petugas salah.");
      return;
    }

    setPetugas(found);
    setSuccess(`Login berhasil. Selamat bertugas, ${found.nama}.`);
  }

  function scanMember(member) {
    setEntryForm((prev) => ({
      ...prev,
      userType: "Member/KTM/RFID",
      rfid: member.rfid,
      nama: member.nama,
      plat: member.plat,
      jenis: member.jenis,
      validasiManual: false,
      catatanManual: "",
    }));

    setSuccess(`Data member ${member.nama} berhasil dibaca dari RFID/KTM.`);
  }

  function syncMember() {
    if (!entryForm.rfid.trim()) {
      setError("RFID/KTM/member card belum diisi.");
      return;
    }

    if (!memberFound) {
      setError("Data RFID/KTM tidak ditemukan. Aktifkan validasi manual jika petugas menyetujui.");
      return;
    }

    setEntryForm((prev) => ({
      ...prev,
      nama: memberFound.nama,
      plat: memberFound.plat,
      jenis: memberFound.jenis,
      validasiManual: false,
      catatanManual: "",
    }));

    setSuccess("Data member cocok dengan data pengendara dan kendaraan.");
  }

  function resetEntryForm() {
    setEntryForm({
      userType: "Pengunjung Umum",
      plat: "",
      rfid: "",
      nama: "",
      jenis: "Motor",
      gerbangMasuk: "Gerbang Masuk A",
      tanggalMasuk: todayDate(),
      waktuMasuk: currentTime(),
      kodeSlot: "",
      validasiManual: false,
      catatanManual: "",
    });
  }

  function handleEntrySubmit(e) {
    e.preventDefault();

    const plat = normalizePlat(entryForm.plat);
    const selectedSlot = entryForm.kodeSlot
      ? slots.find((slot) => slot.kode === entryForm.kodeSlot)
      : slotKosongSesuaiJenis[0];

    if (!plat) {
      setError("Plat nomor wajib diisi atau terbaca dari kamera LPR.");
      return;
    }

    if (activeTransactions.some((trx) => normalizePlat(trx.plat) === plat)) {
      setError("Kendaraan dengan plat ini masih memiliki transaksi aktif.");
      return;
    }

    if (!selectedSlot) {
      setError("Parkir penuh. Tidak ada slot kosong sesuai jenis kendaraan.");
      return;
    }

    if (selectedSlot.status !== "Kosong" || selectedSlot.jenis !== entryForm.jenis) {
      setError("Slot yang dipilih tidak tersedia atau tidak sesuai jenis kendaraan.");
      return;
    }

    let statusValidasi = "Pengunjung Umum";
    let memberId = "-";
    let nama = "Pengunjung Umum";

    if (entryForm.userType === "Member/KTM/RFID") {
      if (!entryForm.rfid.trim()) {
        setError("Pengguna member wajib melakukan tap RFID/KTM/member card.");
        return;
      }

      const dataTidakCocok = !memberFound || normalizePlat(memberFound.plat) !== plat;

      if (dataTidakCocok && !entryForm.validasiManual) {
        setError("Data member tidak valid atau plat tidak cocok. Perlu validasi manual petugas.");
        return;
      }

      if (entryForm.validasiManual && !entryForm.catatanManual.trim()) {
        setError("Catatan validasi manual wajib diisi.");
        return;
      }

      memberId = memberFound?.id || "-";
      nama = memberFound?.nama || entryForm.nama || "Member Validasi Manual";
      statusValidasi = dataTidakCocok ? "Valid Manual - Member Tidak Cocok" : "Valid Member";
    }

    if (entryForm.userType === "Pengunjung Umum" && entryForm.validasiManual && !entryForm.catatanManual.trim()) {
      setError("Catatan validasi manual wajib diisi.");
      return;
    }

    const waktuMasukDate = makeDate(entryForm.tanggalMasuk, entryForm.waktuMasuk);

    const newTransaction = {
      id: nextTransactionId,
      ticketCode: entryForm.userType === "Pengunjung Umum" ? nextTicketCode : entryForm.rfid,
      userType: entryForm.userType,
      memberId,
      nama,
      plat,
      jenis: entryForm.jenis,
      kodeSlot: selectedSlot.kode,
      zona: selectedSlot.zona,
      lantai: selectedSlot.lantai,
      tarifPerJam: selectedSlot.tarifPerJam,
      idPetugas: petugas.id,
      petugas: petugas.nama,
      shiftPetugas: petugas.shift,
      gerbangMasuk: entryForm.gerbangMasuk,
      gerbangKeluar: "-",
      tanggalMasuk: entryForm.tanggalMasuk,
      waktuMasuk: entryForm.waktuMasuk,
      waktuMasukDate,
      tanggalKeluar: "",
      waktuKeluar: "",
      waktuKeluarDate: null,
      statusValidasi,
      statusPembayaran: "Belum Lunas",
      statusTransaksi: "Aktif",
      durasiJam: null,
      tarif: 0,
      denda: 0,
      totalBayar: 0,
      metodePembayaran: "-",
      waktuBayar: null,
      graceUntil: null,
      catatan: entryForm.validasiManual
        ? `Masuk dengan validasi manual. ${entryForm.catatanManual}`
        : "Transaksi masuk berhasil dibuat.",
    };

    setTransactions((prev) => [...prev, newTransaction]);

    setSlots((prev) =>
      prev.map((slot) =>
        slot.kode === selectedSlot.kode
          ? { ...slot, status: "Terisi", transaksiId: nextTransactionId, plat }
          : slot
      )
    );

    setCounter((prev) => prev + 1);
    setSuccess(
      `Transaksi ${nextTransactionId} dibuat. ${
        entryForm.userType === "Pengunjung Umum" ? `QR Ticket: ${nextTicketCode}.` : "Member valid."
      } Palang masuk terbuka.`
    );

    resetEntryForm();
  }

  function hitungPembayaran(trx, tiketHilang = false) {
    const durasiJam = hitungDurasiJam(trx.waktuMasukDate, new Date());
    const jamDibulatkan = Math.max(1, Math.ceil(durasiJam));
    const tarif = trx.tarifPerJam * jamDibulatkan;
    const denda = tiketHilang ? DENDA_TIKET_HILANG : 0;

    return {
      durasiJam,
      tarif,
      denda,
      totalBayar: tarif + denda,
    };
  }

  function handlePayment(trx) {
    if (trx.statusPembayaran === "Lunas") {
      setError("Transaksi ini sudah lunas.");
      return;
    }

    if (paymentForm.tiketHilang && !paymentForm.catatan.trim()) {
      setError("Catatan validasi tiket hilang wajib diisi.");
      return;
    }

    const result = hitungPembayaran(trx, paymentForm.tiketHilang);
    const waktuBayar = new Date();
    const graceUntil = addMinutes(waktuBayar, GRACE_PERIOD_MENIT);

    setTransactions((prev) =>
      prev.map((item) =>
        item.id === trx.id
          ? {
              ...item,
              durasiJam: result.durasiJam,
              tarif: result.tarif,
              denda: result.denda,
              totalBayar: result.totalBayar,
              metodePembayaran: paymentForm.metode,
              statusPembayaran: "Lunas",
              waktuBayar,
              graceUntil,
              statusValidasi: paymentForm.tiketHilang
                ? "Valid Manual - Tiket Hilang"
                : item.statusValidasi,
              catatan: paymentForm.tiketHilang
                ? `Tiket hilang. ${paymentForm.catatan}`
                : "Pembayaran berhasil.",
            }
          : item
      )
    );

    setPaymentForm({ metode: "QRIS", tiketHilang: false, catatan: "" });
    setSuccess(`Pembayaran ${trx.id} berhasil. Total ${formatRupiah(result.totalBayar)}.`);
  }

  function findTransactionForExit() {
    const keyword = exitForm.cari.trim().toLowerCase();
    if (!keyword) return null;

    return activeTransactions.find((trx) => {
      return (
        trx.id.toLowerCase().includes(keyword) ||
        trx.ticketCode.toLowerCase().includes(keyword) ||
        trx.plat.toLowerCase().includes(keyword)
      );
    });
  }

  const exitSearchResult = findTransactionForExit();

  function handleExitByTransaction(trx) {
    const now = new Date();
    const platKeluar = normalizePlat(exitForm.platKeluar);

    if (trx.statusPembayaran !== "Lunas") {
      setError("Kendaraan belum dapat keluar karena pembayaran belum lunas.");
      return;
    }

    if (platKeluar && platKeluar !== normalizePlat(trx.plat) && !exitForm.validasiManual) {
      setError("Plat keluar tidak cocok dengan transaksi. Perlu validasi manual petugas.");
      return;
    }

    if (trx.graceUntil && now > trx.graceUntil && !exitForm.validasiManual) {
      setError("Grace period sudah habis. Perlu validasi manual atau pembayaran ulang.");
      return;
    }

    if (exitForm.validasiManual && !exitForm.catatan.trim()) {
      setError("Catatan validasi manual wajib diisi.");
      return;
    }

    const tanggalKeluar = todayDate();
    const waktuKeluar = currentTime();

    setTransactions((prev) =>
      prev.map((item) =>
        item.id === trx.id
          ? {
              ...item,
              statusTransaksi: "Selesai",
              tanggalKeluar,
              waktuKeluar,
              waktuKeluarDate: now,
              gerbangKeluar: "Gerbang Keluar A",
              catatan: exitForm.validasiManual
                ? `Keluar dengan validasi manual. ${exitForm.catatan}`
                : "Kendaraan keluar normal.",
            }
          : item
      )
    );

    setSlots((prev) =>
      prev.map((slot) =>
        slot.kode === trx.kodeSlot ? { ...slot, status: "Kosong", transaksiId: "", plat: "" } : slot
      )
    );

    setExitForm({ cari: "", platKeluar: "", validasiManual: false, catatan: "" });
    setSuccess(`Palang keluar terbuka. Transaksi ${trx.id} selesai dan slot ${trx.kodeSlot} kosong.`);
  }

  function exportCsv() {
    const headers = [
      "ID Transaksi",
      "Kode Tiket/RFID",
      "Tipe Pengguna",
      "Plat Nomor",
      "Jenis",
      "Tanggal Masuk",
      "Waktu Masuk",
      "Tanggal Keluar",
      "Waktu Keluar",
      "Slot",
      "Status Validasi",
      "Status Pembayaran",
      "Status Transaksi",
      "Tarif",
      "Denda",
      "Total Bayar",
      "Metode",
      "Petugas",
      "Shift",
      "Catatan",
    ];

    const rows = filteredReport.map((trx) => [
      trx.id,
      trx.ticketCode,
      trx.userType,
      trx.plat,
      trx.jenis,
      trx.tanggalMasuk,
      trx.waktuMasuk,
      trx.tanggalKeluar || "-",
      trx.waktuKeluar || "-",
      trx.kodeSlot,
      trx.statusValidasi,
      trx.statusPembayaran,
      trx.statusTransaksi,
      trx.tarif,
      trx.denda,
      trx.totalBayar,
      trx.metodePembayaran,
      trx.petugas,
      trx.shiftPetugas,
      trx.catatan,
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(";"))
      .join("\n");

    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "laporan-keuangan-parkir.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function resetDemo() {
    setSlots(INITIAL_SLOTS);
    setTransactions([]);
    setCounter(231);
    resetEntryForm();
    setPaymentForm({ metode: "QRIS", tiketHilang: false, catatan: "" });
    setExitForm({ cari: "", platKeluar: "", validasiManual: false, catatan: "" });
    setReportFilter({ tanggalAwal: "", tanggalAkhir: "", jenis: "Semua", statusBayar: "Semua", metode: "Semua" });
    clearMessage();
  }

  if (!petugas) {
    return (
      <div className="min-h-screen bg-slate-100 p-4 sm:p-6">
        <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <LogIn className="h-5 w-5 text-slate-700" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">Login Petugas</p>
              <h1 className="text-lg font-semibold text-slate-900">Sistem Informasi Parkir</h1>
            </div>
          </div>

          {message.text && (
            <div className={`mb-3 flex items-center justify-between rounded border px-3 py-2 text-sm ${
              message.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}>
              <span>{message.text}</span>
              <button onClick={clearMessage}><X className="h-4 w-4" /></button>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-slate-500">Username</label>
              <input
                value={loginForm.username}
                onChange={(e) => setLoginForm((prev) => ({ ...prev, username: e.target.value }))}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-500">Password</label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button className="w-full rounded bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800">
              Masuk Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-5 py-4 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-400">Sistem Parkir Kendaraan</p>
            <h1 className="text-lg font-semibold sm:text-xl">QR Ticket, RFID, LPR, Slot, Pembayaran, dan Laporan</h1>
            <p className="mt-1 text-xs text-slate-300">
              Petugas: {petugas.nama} - {petugas.role} Shift {petugas.shift}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={resetDemo}
              className="inline-flex items-center gap-2 rounded border border-slate-600 px-3 py-2 text-xs hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset Demo
            </button>

            <button
              onClick={() => setPetugas(null)}
              className="inline-flex items-center gap-2 rounded bg-white px-3 py-2 text-xs text-slate-900 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 bg-slate-50 p-3 sm:flex">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center justify-center gap-2 rounded px-3 py-2 text-xs font-medium ${
                  activeTab === tab.key ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {message.text && (
          <div className={`m-4 flex items-center justify-between rounded border px-3 py-2 text-sm ${
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}>
            <span className="flex items-center gap-2">
              {message.type === "success" ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {message.text}
            </span>
            <button onClick={clearMessage}><X className="h-4 w-4" /></button>
          </div>
        )}

        <div className="p-4">
          {activeTab === "masuk" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <form onSubmit={handleEntrySubmit} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 lg:col-span-2">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Jenis Pengguna</label>
                    <select
                      value={entryForm.userType}
                      onChange={(e) => updateEntry("userType", e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option>Pengunjung Umum</option>
                      <option>Member/KTM/RFID</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Plat Nomor / LPR</label>
                    <input
                      value={entryForm.plat}
                      onChange={(e) => updateEntry("plat", e.target.value)}
                      placeholder="AB 1234 CD"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">RFID/KTM</label>
                    <input
                      value={entryForm.rfid}
                      onChange={(e) => updateEntry("rfid", e.target.value)}
                      placeholder="RFID-KTM-3308"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Nama</label>
                    <input
                      value={entryForm.nama}
                      onChange={(e) => updateEntry("nama", e.target.value)}
                      placeholder="Otomatis untuk member"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Jenis Kendaraan</label>
                    <select
                      value={entryForm.jenis}
                      onChange={(e) => updateEntry("jenis", e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option>Motor</option>
                      <option>Mobil</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Slot</label>
                    <select
                      value={entryForm.kodeSlot}
                      onChange={(e) => updateEntry("kodeSlot", e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="">Otomatis slot terdekat</option>
                      {slotKosongSesuaiJenis.map((slot) => (
                        <option key={slot.kode} value={slot.kode}>
                          {slot.kode} - {slot.lantai} Zona {slot.zona}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Tanggal Masuk</label>
                    <input
                      type="date"
                      value={entryForm.tanggalMasuk}
                      onChange={(e) => updateEntry("tanggalMasuk", e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Waktu Masuk</label>
                    <input
                      type="time"
                      value={entryForm.waktuMasuk}
                      onChange={(e) => updateEntry("waktuMasuk", e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={entryForm.validasiManual}
                    onChange={(e) => updateEntry("validasiManual", e.target.checked)}
                  />
                  Validasi manual petugas
                </label>

                <input
                  value={entryForm.catatanManual}
                  onChange={(e) => updateEntry("catatanManual", e.target.value)}
                  placeholder="Catatan manual jika RFID/plat tidak cocok"
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />

                <div className="flex flex-wrap gap-2">
                  <button className="rounded bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800">
                    Buat Transaksi Masuk
                  </button>
                  <button type="button" onClick={syncMember} className="rounded border border-slate-300 px-4 py-2 text-sm text-slate-700">
                    Sinkron Member
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                <InfoBox title="Simulasi RFID/KTM" icon={ShieldCheck}>
                  Klik salah satu data member untuk mensimulasikan tap kartu.
                </InfoBox>

                {MEMBERS.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => scanMember(member)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-3 text-left hover:bg-slate-50"
                  >
                    <p className="text-sm font-semibold text-slate-800">{member.nama}</p>
                    <p className="text-xs text-slate-500">{member.rfid}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <PlatBadge plat={member.plat} />
                      <Badge tone="blue">{member.jenis}</Badge>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === "slot" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <SummaryCard label="Total Slot" value={slots.length} />
                <SummaryCard label="Kosong" value={slotKosong.length} />
                <SummaryCard label="Terisi" value={slots.length - slotKosong.length} />
                <SummaryCard label="Transaksi Aktif" value={activeTransactions.length} />
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
                {zonaRekomendasi.map((zona) => (
                  <SummaryCard key={zona.label} label={zona.label} value={`${zona.kosong}/${zona.total}`} helper="slot kosong" />
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {slots.map((slot) => (
                  <div key={slot.kode} className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-lg font-semibold text-slate-900">{slot.kode}</p>
                      <Badge tone={slot.status === "Kosong" ? "green" : "red"}>{slot.status}</Badge>
                    </div>
                    <p className="text-xs text-slate-500">{slot.lantai} - Zona {slot.zona}</p>
                    <p className="text-xs text-slate-500">{slot.jenis} - {formatRupiah(slot.tarifPerJam)}/jam</p>
                    {slot.plat && <p className="mt-2 text-xs font-semibold text-slate-700">{slot.plat}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "bayar" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <InfoBox title="Pembayaran" icon={CreditCard}>
                  Sistem mencari transaksi aktif, menghitung durasi, tarif, denda tiket hilang, lalu mengubah status menjadi lunas.
                </InfoBox>
                <InfoBox title="Grace Period" icon={Ticket}>
                  Setelah lunas, kendaraan diberi waktu {GRACE_PERIOD_MENIT} menit untuk keluar.
                </InfoBox>
                <InfoBox title="Validasi Manual" icon={ShieldCheck}>
                  Diperlukan untuk kasus tiket hilang atau anomali transaksi.
                </InfoBox>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Metode Pembayaran</label>
                    <select
                      value={paymentForm.metode}
                      onChange={(e) => setPaymentForm((prev) => ({ ...prev, metode: e.target.value }))}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option>QRIS</option>
                      <option>E-Money</option>
                      <option>Debit</option>
                      <option>Tunai</option>
                      <option>Saldo Member</option>
                    </select>
                  </div>

                  <label className="mt-6 flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={paymentForm.tiketHilang}
                      onChange={(e) => setPaymentForm((prev) => ({ ...prev, tiketHilang: e.target.checked }))}
                    />
                    Tiket hilang
                  </label>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Catatan Validasi</label>
                    <input
                      value={paymentForm.catatan}
                      onChange={(e) => setPaymentForm((prev) => ({ ...prev, catatan: e.target.value }))}
                      placeholder="Wajib jika tiket hilang"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {activeTransactions.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">Belum ada kendaraan aktif.</div>
              ) : (
                <div className="space-y-3">
                  {activeTransactions.map((trx) => {
                    const preview = hitungPembayaran(trx, paymentForm.tiketHilang);

                    return (
                      <div key={trx.id} className="rounded-lg border border-slate-200 bg-white p-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="mb-2 flex items-center gap-2">
                              <PlatBadge plat={trx.plat} />
                              <Badge tone={trx.statusPembayaran === "Lunas" ? "green" : "amber"}>
                                {trx.statusPembayaran}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-500">{trx.id} - {trx.ticketCode} - {trx.userType}</p>
                            <p className="text-xs text-slate-500">
                              Masuk {formatTanggal(trx.tanggalMasuk)} pukul {trx.waktuMasuk} - Slot {trx.kodeSlot}
                            </p>
                          </div>

                          <div className="text-right text-sm">
                            <p>Durasi: {formatDurasi(preview.durasiJam)}</p>
                            <p>Tarif: {formatRupiah(preview.tarif)}</p>
                            <p>Denda: {formatRupiah(preview.denda)}</p>
                            <p className="font-semibold text-slate-900">Total: {formatRupiah(preview.totalBayar)}</p>
                          </div>

                          <button
                            onClick={() => handlePayment(trx)}
                            disabled={trx.statusPembayaran === "Lunas"}
                            className={`rounded px-3 py-2 text-xs ${
                              trx.statusPembayaran === "Lunas"
                                ? "bg-slate-100 text-slate-400"
                                : "bg-slate-900 text-white hover:bg-slate-800"
                            }`}
                          >
                            Konfirmasi Pembayaran
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "keluar" && (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Cari ID / QR / RFID / Plat</label>
                    <input
                      value={exitForm.cari}
                      onChange={(e) => setExitForm((prev) => ({ ...prev, cari: e.target.value }))}
                      placeholder="TR-0231 / QR-00231 / AB 3308 CP"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Plat Keluar / LPR</label>
                    <input
                      value={exitForm.platKeluar}
                      onChange={(e) => setExitForm((prev) => ({ ...prev, platKeluar: e.target.value }))}
                      placeholder="Kosongkan jika tidak dibaca"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <label className="mt-6 flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={exitForm.validasiManual}
                      onChange={(e) => setExitForm((prev) => ({ ...prev, validasiManual: e.target.checked }))}
                    />
                    Validasi manual
                  </label>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">Catatan Manual</label>
                    <input
                      value={exitForm.catatan}
                      onChange={(e) => setExitForm((prev) => ({ ...prev, catatan: e.target.value }))}
                      placeholder="Wajib jika validasi manual"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {exitForm.cari && !exitSearchResult && (
                <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  Transaksi tidak ditemukan. Jika tiket hilang, cari berdasarkan plat LPR atau tahan kendaraan untuk pemeriksaan.
                </div>
              )}

              {exitSearchResult && (
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <PlatBadge plat={exitSearchResult.plat} />
                        <Badge tone={exitSearchResult.statusPembayaran === "Lunas" ? "green" : "amber"}>
                          {exitSearchResult.statusPembayaran}
                        </Badge>
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{exitSearchResult.id}</p>
                      <p className="text-xs text-slate-500">Tiket/RFID: {exitSearchResult.ticketCode}</p>
                      <p className="text-xs text-slate-500">Grace sampai: {formatDateTime(exitSearchResult.graceUntil)}</p>
                      <p className="text-xs text-slate-500">Total bayar: {formatRupiah(exitSearchResult.totalBayar)}</p>
                    </div>

                    <button
                      onClick={() => handleExitByTransaction(exitSearchResult)}
                      className="rounded bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800"
                    >
                      Buka Palang Keluar
                    </button>
                  </div>
                </div>
              )}

              {!exitForm.cari && (
                <div className="space-y-3">
                  {activeTransactions.length === 0 ? (
                    <div className="py-10 text-center text-sm text-slate-500">Tidak ada kendaraan aktif.</div>
                  ) : (
                    activeTransactions.map((trx) => (
                      <div key={trx.id} className="rounded-lg border border-slate-200 bg-white p-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="mb-1 flex items-center gap-2">
                              <PlatBadge plat={trx.plat} />
                              <Badge tone={trx.statusPembayaran === "Lunas" ? "green" : "amber"}>
                                {trx.statusPembayaran}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-500">{trx.id} - {trx.ticketCode} - Slot {trx.kodeSlot}</p>
                          </div>

                          <button
                            onClick={() => handleExitByTransaction(trx)}
                            className="rounded bg-slate-900 px-3 py-1.5 text-xs text-white hover:bg-slate-800"
                          >
                            Proses Keluar
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "laporan" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <InfoBox title="Sumber Data" icon={Database}>
                  Laporan mengambil data transaksi, kendaraan, slot, petugas, gerbang, pembayaran, dan validasi manual.
                </InfoBox>
                <InfoBox title="Perhitungan" icon={FileText}>
                  Sistem menghitung kendaraan masuk, keluar, sedang parkir, pendapatan, denda, jenis kendaraan, metode bayar, dan shift.
                </InfoBox>
                <InfoBox title="Output" icon={Download}>
                  Data laporan dapat ditampilkan di dashboard dan diekspor ke CSV.
                </InfoBox>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                <SummaryCard label="Masuk" value={reportSummary.kendaraanMasuk} />
                <SummaryCard label="Keluar" value={reportSummary.kendaraanKeluar} />
                <SummaryCard label="Parkir" value={reportSummary.sedangParkir} />
                <SummaryCard label="Pendapatan" value={formatRupiah(reportSummary.totalPendapatan)} />
                <SummaryCard label="Denda" value={formatRupiah(reportSummary.totalDenda)} />
                <SummaryCard label="Manual" value={reportSummary.validManual} />
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                  <input type="date" value={reportFilter.tanggalAwal} onChange={(e) => updateReport("tanggalAwal", e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm" />
                  <input type="date" value={reportFilter.tanggalAkhir} onChange={(e) => updateReport("tanggalAkhir", e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm" />
                  <select value={reportFilter.jenis} onChange={(e) => updateReport("jenis", e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm">
                    <option>Semua</option>
                    <option>Motor</option>
                    <option>Mobil</option>
                  </select>
                  <select value={reportFilter.statusBayar} onChange={(e) => updateReport("statusBayar", e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm">
                    <option>Semua</option>
                    <option>Belum Lunas</option>
                    <option>Lunas</option>
                  </select>
                  <select value={reportFilter.metode} onChange={(e) => updateReport("metode", e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm">
                    <option>Semua</option>
                    <option>QRIS</option>
                    <option>E-Money</option>
                    <option>Debit</option>
                    <option>Tunai</option>
                    <option>Saldo Member</option>
                  </select>
                </div>

                <button
                  onClick={exportCsv}
                  className="mt-3 inline-flex items-center gap-2 rounded bg-slate-900 px-3 py-1.5 text-xs text-white hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <SummaryCard label="Rekap Jenis" value={Object.entries(reportSummary.rekapJenis).map(([k, v]) => `${k}: ${v}`).join(" | ") || "-"} />
                <SummaryCard label="Rekap Metode" value={Object.entries(reportSummary.rekapMetode).map(([k, v]) => `${k}: ${v}`).join(" | ") || "-"} />
                <SummaryCard label="Rekap Shift" value={Object.entries(reportSummary.rekapShift).map(([k, v]) => `${k}: ${v}`).join(" | ") || "-"} />
              </div>

              {filteredReport.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">Belum ada data transaksi untuk laporan.</div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full bg-white text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500">
                        <th className="px-3 py-2">ID</th>
                        <th className="px-3 py-2">Tiket/RFID</th>
                        <th className="px-3 py-2">Plat</th>
                        <th className="px-3 py-2">Jenis</th>
                        <th className="px-3 py-2">Masuk</th>
                        <th className="px-3 py-2">Keluar</th>
                        <th className="px-3 py-2">Slot</th>
                        <th className="px-3 py-2">Bayar</th>
                        <th className="px-3 py-2">Total</th>
                        <th className="px-3 py-2">Metode</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Catatan</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredReport.map((trx) => (
                        <tr key={trx.id} className="border-b border-slate-100 align-top">
                          <td className="px-3 py-2 font-mono text-xs">{trx.id}</td>
                          <td className="px-3 py-2 font-mono text-xs">{trx.ticketCode}</td>
                          <td className="px-3 py-2"><PlatBadge plat={trx.plat} /></td>
                          <td className="px-3 py-2">{trx.jenis}</td>
                          <td className="px-3 py-2 text-xs">{formatTanggal(trx.tanggalMasuk)} {trx.waktuMasuk}</td>
                          <td className="px-3 py-2 text-xs">{trx.tanggalKeluar ? `${formatTanggal(trx.tanggalKeluar)} ${trx.waktuKeluar}` : "-"}</td>
                          <td className="px-3 py-2">{trx.kodeSlot}</td>
                          <td className="px-3 py-2">
                            <Badge tone={trx.statusPembayaran === "Lunas" ? "green" : "amber"}>{trx.statusPembayaran}</Badge>
                          </td>
                          <td className="px-3 py-2">{formatRupiah(trx.totalBayar)}</td>
                          <td className="px-3 py-2">{trx.metodePembayaran}</td>
                          <td className="px-3 py-2">
                            <Badge tone={trx.statusTransaksi === "Selesai" ? "green" : "blue"}>{trx.statusTransaksi}</Badge>
                          </td>
                          <td className="min-w-56 px-3 py-2 text-xs text-slate-600">{trx.catatan}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}