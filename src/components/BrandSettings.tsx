/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { SystemSettings } from "../types";
import {
  Building2,
  Image,
  Palette,
  Upload,
  Trash2,
  RotateCcw,
  Check,
  Smartphone,
  Mail,
  Phone,
  MapPin,
  Sliders,
  ShieldAlert,
  Sparkles,
  AlertOctagon,
  Wrench,
  FileText
} from "lucide-react";

interface BrandSettingsProps {
  settings: SystemSettings;
  setSettings: (settings: SystemSettings) => void;
  addAuditLog: (actor: string, action: string, detail: string, level?: "info" | "warning" | "error") => void;
  currentUser: string;
}

const THEME_PRESETS = [
  {
    name: "Tactical Stealth (Default)",
    id: "stealth",
    primary: "#4f46e5",
    secondary: "#0f172a",
    accent: "#6366f1",
    background: "#020617",
    header: "#0b0f19",
    footer: "#070a13",
    button: "#4f46e5"
  },
  {
    name: "Desert Camouflage",
    id: "desert",
    primary: "#b45309",
    secondary: "#1c1917",
    accent: "#f59e0b",
    background: "#0c0a09",
    header: "#171412",
    footer: "#120f0e",
    button: "#b45309"
  },
  {
    name: "Navy Command Fleet",
    id: "navy",
    primary: "#1d4ed8",
    secondary: "#030712",
    accent: "#38bdf8",
    background: "#02040a",
    header: "#080c18",
    footer: "#04060d",
    button: "#1d4ed8"
  },
  {
    name: "Jungle Commando",
    id: "jungle",
    primary: "#15803d",
    secondary: "#052e16",
    accent: "#84cc16",
    background: "#021206",
    header: "#051c0b",
    footer: "#031207",
    button: "#15803d"
  }
];

export default function BrandSettings({
  settings,
  setSettings,
  addAuditLog,
  currentUser
}: BrandSettingsProps) {
  const [activeSubTab, setActiveSubTab] = useState<"org" | "logos" | "theme" | "system">("org");
  const [draft, setDraft] = useState<SystemSettings>({ ...settings });
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");

  useEffect(() => {
    setDraft({ ...settings });
  }, [settings]);

  // Handle Drag Over
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // Convert File to Base64
  const processFile = (file: File, field: keyof SystemSettings) => {
    const allowedFormats = ["image/png", "image/jpeg", "image/jpg", "image/svg+xml", "image/webp"];
    if (!allowedFormats.includes(file.type)) {
      setErrorMsg("Supported image formats are PNG, JPG, JPEG, SVG, and WEBP only.");
      setSuccessMsg("");
      return;
    }

    // Validate size (5MB max)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setErrorMsg("Image size exceeds the 5MB maximum limit.");
      setSuccessMsg("");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setDraft((prev) => ({
        ...prev,
        [field]: base64String
      }));
      setErrorMsg("");
      setSuccessMsg(`Loaded asset preview for '${String(field)}'. Click 'Save Configuration' to apply.`);
    };
    reader.readAsDataURL(file);
  };

  // Handle Drop event
  const handleDrop = (e: React.DragEvent, field: keyof SystemSettings) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0], field);
    }
  };

  // Handle Manual File Select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: keyof SystemSettings) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0], field);
    }
  };

  // Clear a dynamic logo
  const clearLogo = (field: keyof SystemSettings, label: string) => {
    setDraft((prev) => ({
      ...prev,
      [field]: ""
    }));
    setSuccessMsg(`Cleared ${label} image from preview. Click 'Save Configuration' to apply.`);
  };

  // Save changes
  const handleSaveAll = async () => {
    try {
      setSettings(draft);
      setSuccessMsg("All branding, organization, and system configurations saved successfully!");
      setErrorMsg("");
      addAuditLog(currentUser, "UPDATE_BRANDING", "Admin successfully updated organization settings, logos, color themes, and emergency parameters.", "info");
      
      setTimeout(() => setSuccessMsg(""), 5000);
    } catch (e) {
      setErrorMsg("Failed to persist branding settings.");
      setSuccessMsg("");
    }
  };

  // Reset to default settings
  const handleResetDefaults = () => {
    if (window.confirm("Are you sure you want to restore default system configuration and branding?")) {
      const defaults: Partial<SystemSettings> = {
        orgName: "21 MTN DIV Garrison",
        cinemaHallName: "21 MTN DIV Garrison Cinema",
        cinemaHallSubtitle: "HQ 21 Mountain Division",
        appName: "Garrison Cinema Portal",
        headerTitle: "GARRISON CINEMA",
        footerText: "HQ 21 Mountain Division • Srinagar Cantonment",
        copyrightText: "© 2026 Indian Army Garrison Services. All Rights Reserved.",
        welcomeMessage: "Welcome to the 21 Mountain Division Tactical Booking Portal. Please log in or select showtime slots.",
        contactNumber: "ASCON-21045",
        emailAddress: "garrison.cinema.sgr@indianarmy.nic.in",
        physicalAddress: "HQ 21 MTN DIV, Srinagar Cantonment, J&K - 190001",
        appLogo: "",
        organizationLogo: "",
        splashScreenLogo: "",
        loginScreenLogo: "",
        loginBackground: "",
        ticketLogo: "",
        qrTicketLogo: "",
        headerLogo: "",
        footerLogo: "",
        favicon: "",
        adminPanelLogo: "",
        colorPrimary: "#4f46e5",
        colorSecondary: "#0f172a",
        colorAccent: "#6366f1",
        colorBackground: "#020617",
        colorHeader: "#0b0f19",
        colorFooter: "#070a13",
        colorButton: "#4f46e5",
        appIcon: "",
        appLogoText: "21",
        appIconName: "film",
        appHeading: "Garrison Ticket Booking Portal",
        appSubheading: "21 MTN DIV SIG REGT • Srinagar Cantt",
        loginHeading: "Garrison Secure Login",
        loginSubheading: "Authorized Defense Personnel Only",
        emergencyNumberCivil: "",
        emergencyNumberAscon: "ASCON-21045",
        holdSeconds: 600,
        maintenanceMode: false,
        maintenanceMessage: "The ticketing portal is undergoing emergency scheduled database synchronization. Offline manual bookings at the counter remain fully functional."
      };
      setDraft((prev) => ({
        ...prev,
        ...defaults
      }));
      setSuccessMsg("Restored default system settings. Press 'Save Configuration' to write back.");
      setErrorMsg("");
      addAuditLog(currentUser, "RESET_BRANDING_DEFAULTS", "Triggered a restoration of system default branding & configuration states.", "warning");
    }
  };

  // Apply Theme Preset
  const applyThemePreset = (preset: typeof THEME_PRESETS[0]) => {
    setDraft((prev) => ({
      ...prev,
      colorPrimary: preset.primary,
      colorSecondary: preset.secondary,
      colorAccent: preset.accent,
      colorBackground: preset.background,
      colorHeader: preset.header,
      colorFooter: preset.footer,
      colorButton: preset.button
    }));
    addAuditLog(currentUser, "APPLY_THEME_PRESET", `Applied visual preset: ${preset.name}`, "info");
  };

  // Render file uploader helper
  const LogoUploader = ({ label, field, description }: { label: string; field: keyof SystemSettings; description: string }) => {
    const value = draft[field] as string;
    const fileInputId = `file-upload-${field}`;

    return (
      <div className="bg-white/[0.02] border border-white/5 p-4 rounded-xl flex flex-col space-y-3" id={`logo-card-${field}`}>
        <div className="flex justify-between items-start">
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">{label}</h4>
            <p className="text-[10px] text-slate-400 leading-relaxed mt-0.5">{description}</p>
          </div>
          {value && (
            <button
              type="button"
              onClick={() => clearLogo(field, label)}
              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/25 text-red-400 transition-all cursor-pointer"
              title="Delete logo"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>

        {/* DRAG AND DROP BOX */}
        <div
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, field)}
          className={`h-24 border border-dashed rounded-xl flex flex-col items-center justify-center relative overflow-hidden transition-all bg-slate-950/40 ${
            value ? "border-emerald-500/30" : "border-white/10 hover:border-indigo-500/40"
          }`}
          id={`drop-zone-${field}`}
        >
          {value ? (
            <div className="flex items-center gap-3 p-2 w-full h-full relative group">
              <img
                src={value}
                alt={`${label} Preview`}
                className="max-h-full max-w-[50%] object-contain mx-auto rounded-lg shadow-md"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                <span className="text-[9px] font-mono font-bold uppercase text-emerald-400 tracking-wider">
                  ACTIVE PREVIEW LOADED
                </span>
              </div>
            </div>
          ) : (
            <label
              htmlFor={fileInputId}
              className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer p-4 text-center"
            >
              <Upload size={16} className="text-slate-500 mb-1" />
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">
                Upload Asset
              </span>
              <span className="text-[8px] text-slate-500 mt-0.5">Drag files or click here</span>
            </label>
          )}
          <input
            id={fileInputId}
            type="file"
            accept=".png,.jpg,.jpeg,.svg,.webp"
            onChange={(e) => handleFileChange(e, field)}
            className="hidden"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6" id="brand-settings-panel">
      {/* HEADER BAR */}
      <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="text-indigo-400 shrink-0" size={18} />
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Branding Settings & System Config
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 block mt-1">
            Consolidated portal parameters. Customize colors, details, upload official logos, and manage emergency systems instantly.
          </span>
        </div>

        {/* Save/Reset controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-bold uppercase tracking-wide transition-all cursor-pointer"
            id="brand-reset-defaults-btn"
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-black uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(99,102,241,0.3)] cursor-pointer"
            id="brand-save-all-btn"
          >
            <Check size={13} />
            <span>Save Configuration</span>
          </button>
        </div>
      </div>

      {/* ALERT BOXES */}
      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2 animate-pulse" id="brand-error-alert">
          <ShieldAlert className="text-red-400 shrink-0" size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2 animate-fadeIn" id="brand-success-alert">
          <Sparkles className="text-emerald-400 shrink-0" size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* SECTION NAVIGATION TABS */}
      <div className="flex border-b border-white/10 overflow-x-auto" id="brand-sub-nav">
        {[
          { id: "org", label: "Organization Details", icon: Building2 },
          { id: "logos", label: "Logo & Asset Upload", icon: Image },
          { id: "theme", label: "Visual Theme & Colors", icon: Palette },
          { id: "system", label: "System & Maintenance", icon: Sliders }
        ].map((sub) => {
          const Icon = sub.icon;
          const isActive = activeSubTab === sub.id;
          return (
            <button
              key={sub.id}
              onClick={() => setActiveSubTab(sub.id as any)}
              className={`flex items-center gap-2 px-5 py-3 border-b-2 text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "border-indigo-500 text-white bg-white/[0.02]"
                  : "border-transparent text-slate-400 hover:text-white hover:bg-white/[0.01]"
              }`}
              id={`brand-subtab-${sub.id}`}
            >
              <Icon size={14} />
              {sub.label}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB CONTENTS */}
      <div className="bg-white/5 border border-white/10 p-5 rounded-2xl shadow-inner space-y-6">
        
        {/* SUB-TAB 1: ORGANIZATION TEXTS */}
        {activeSubTab === "org" && (
          <div className="space-y-6 animate-fadeIn" id="brand-tab-org">
            <div className="border-b border-white/5 pb-2">
              <h4 className="text-xs font-mono uppercase text-indigo-400 font-bold tracking-widest">
                Garrison & Cinema Hall Details
              </h4>
              <p className="text-[10px] text-slate-400">
                Configure administrative unit details, cinema titles, support hotlines, and welcoming screens.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">Organization / Unit Name</label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-3 text-slate-500" size={14} />
                  <input
                    type="text"
                    value={draft.orgName || ""}
                    onChange={(e) => setDraft({ ...draft, orgName: e.target.value })}
                    className="w-full bg-slate-900 border border-white/15 text-white pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                    placeholder="e.g., 21 MTN DIV Garrison"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">Cinema Hall Name</label>
                <div className="relative">
                  <Sliders className="absolute left-3.5 top-3 text-slate-500" size={14} />
                  <input
                    type="text"
                    value={draft.cinemaHallName || ""}
                    onChange={(e) => setDraft({ ...draft, cinemaHallName: e.target.value })}
                    className="w-full bg-slate-900 border border-white/15 text-white pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                    placeholder="e.g., 21 MTN DIV Garrison Cinema"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">Cinema Hall Subtitle</label>
                <input
                  type="text"
                  value={draft.cinemaHallSubtitle || ""}
                  onChange={(e) => setDraft({ ...draft, cinemaHallSubtitle: e.target.value })}
                  className="w-full bg-slate-900 border border-white/15 text-white px-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  placeholder="e.g., HQ 21 Mountain Division"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">App Display Name</label>
                <input
                  type="text"
                  value={draft.appName || ""}
                  onChange={(e) => setDraft({ ...draft, appName: e.target.value })}
                  className="w-full bg-slate-900 border border-white/15 text-white px-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  placeholder="e.g., Garrison Cinema Portal"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">Header Branding Title</label>
                <input
                  type="text"
                  value={draft.headerTitle || ""}
                  onChange={(e) => setDraft({ ...draft, headerTitle: e.target.value })}
                  className="w-full bg-slate-900 border border-white/15 text-white px-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  placeholder="e.g., GARRISON CINEMA"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">Footer Context Info</label>
                <input
                  type="text"
                  value={draft.footerText || ""}
                  onChange={(e) => setDraft({ ...draft, footerText: e.target.value })}
                  className="w-full bg-slate-900 border border-white/15 text-white px-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  placeholder="HQ 21 Mountain Division • Srinagar Cantonment"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-slate-300 font-medium block">Copyright Disclaimer Text</label>
                <input
                  type="text"
                  value={draft.copyrightText || ""}
                  onChange={(e) => setDraft({ ...draft, copyrightText: e.target.value })}
                  className="w-full bg-slate-900 border border-white/15 text-white px-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  placeholder="© 2026 Indian Army Garrison Services. All Rights Reserved."
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-slate-300 font-medium block">Welcome Message</label>
                <textarea
                  value={draft.welcomeMessage || ""}
                  onChange={(e) => setDraft({ ...draft, welcomeMessage: e.target.value })}
                  className="w-full bg-slate-900 border border-white/15 text-white px-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  rows={2}
                  placeholder="Enter custom welcoming text shown on login and splash views"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">Contact Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3 text-slate-500" size={14} />
                  <input
                    type="text"
                    value={draft.contactNumber || ""}
                    onChange={(e) => setDraft({ ...draft, contactNumber: e.target.value })}
                    className="w-full bg-slate-900 border border-white/15 text-white pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                    placeholder="ASCON-21045"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">Support Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 text-slate-500" size={14} />
                  <input
                    type="email"
                    value={draft.emailAddress || ""}
                    onChange={(e) => setDraft({ ...draft, emailAddress: e.target.value })}
                    className="w-full bg-slate-900 border border-white/15 text-white pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                    placeholder="garrison.cinema.sgr@indianarmy.nic.in"
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-slate-300 font-medium block">Physical HQ Office Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3 text-slate-500" size={14} />
                  <input
                    type="text"
                    value={draft.physicalAddress || ""}
                    onChange={(e) => setDraft({ ...draft, physicalAddress: e.target.value })}
                    className="w-full bg-slate-900 border border-white/15 text-white pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                    placeholder="HQ 21 MTN DIV, Srinagar Cantonment, J&K - 190001"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: LOGOS MANAGEMENT */}
        {activeSubTab === "logos" && (
          <div className="space-y-6 animate-fadeIn" id="brand-tab-logos">
            <div className="border-b border-white/5 pb-2">
              <h4 className="text-xs font-mono uppercase text-indigo-400 font-bold tracking-widest">
                Logo & Media Asset Uploads
              </h4>
              <p className="text-[10px] text-slate-400">
                Replace text headings or placeholder logos with custom unit insignias, backgrounds, or app icons.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <LogoUploader
                label="Organization Logo"
                field="organizationLogo"
                description="Master unit or official regimental insignia used in reports."
              />
              <LogoUploader
                label="Login Screen Logo"
                field="loginScreenLogo"
                description="Overwrites the top brand badge on the secure system credentials form."
              />
              <LogoUploader
                label="Login Background Image"
                field="loginBackground"
                description="Dynamic background cover image displayed behind the secure system credentials form."
              />
              <LogoUploader
                label="App Logo"
                field="appLogo"
                description="General application branding logo shown inside primary navigation bars."
              />
              <LogoUploader
                label="Splash Screen Logo"
                field="splashScreenLogo"
                description="Displayed in the center of the loading splash screen on mount."
              />
              <LogoUploader
                label="Ticket Logo"
                field="ticketLogo"
                description="Printed on PDF/Paper tickets issued to defense personnel."
              />
              <LogoUploader
                label="QR Ticket Logo"
                field="qrTicketLogo"
                description="Center-inset thumbnail or custom watermark for issued ticket codes."
              />
              <LogoUploader
                label="Header Logo"
                field="headerLogo"
                description="Top navigation bar icon shown in both admin consoles and customer apps."
              />
              <LogoUploader
                label="Footer Logo"
                field="footerLogo"
                description="Small visual insignia displayed in the lower margin of portal footers."
              />
            </div>
          </div>
        )}

        {/* SUB-TAB 3: COLORS & PRESETS */}
        {activeSubTab === "theme" && (
          <div className="space-y-6 animate-fadeIn" id="brand-tab-theme">
            <div className="border-b border-white/5 pb-2">
              <h4 className="text-xs font-mono uppercase text-indigo-400 font-bold tracking-widest">
                Visual Color Themes & Branding Palettes
              </h4>
              <p className="text-[10px] text-slate-400">
                Deploy tactical visual presets or configure granular color sliders to synchronize client UI designs instantly.
              </p>
            </div>

            {/* PRESETS GRID */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 block font-bold">
                Visual Theme Presets:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {THEME_PRESETS.map((p) => {
                  const isActivePreset = 
                    draft.colorPrimary === p.primary &&
                    draft.colorBackground === p.background &&
                    draft.colorButton === p.button;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyThemePreset(p)}
                      className={`p-3 rounded-xl border flex flex-col text-left space-y-2 transition-all cursor-pointer hover:bg-white/[0.03] ${
                        isActivePreset 
                          ? "border-indigo-500 bg-white/5 shadow-md" 
                          : "border-white/10 bg-transparent"
                      }`}
                      id={`preset-btn-${p.id}`}
                    >
                      <div className="flex justify-between items-center w-full">
                        <span className="text-[10px] font-bold text-white leading-none">{p.name}</span>
                        {isActivePreset && <Check className="text-indigo-400 shrink-0" size={12} />}
                      </div>
                      <div className="flex gap-1 h-3.5 w-full rounded overflow-hidden">
                        <div style={{ backgroundColor: p.primary, flex: "1" }} />
                        <div style={{ backgroundColor: p.accent, flex: "1" }} />
                        <div style={{ backgroundColor: p.header, flex: "1" }} />
                        <div style={{ backgroundColor: p.background, flex: "1" }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CUSTOM PICKERS LIST */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3">
              {/* PICKERS */}
              <div className="lg:col-span-5 space-y-4 text-xs">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 block font-bold">
                  Branding Colors (Hex Codes):
                </span>

                {[
                  { label: "Primary Accent Color", field: "colorPrimary" },
                  { label: "Secondary Color", field: "colorSecondary" },
                  { label: "Theme Accent Highlighter", field: "colorAccent" },
                  { label: "Main Canvas Background", field: "colorBackground" },
                  { label: "Header Area Background", field: "colorHeader" },
                  { label: "Footer Area Background", field: "colorFooter" },
                  { label: "Primary Button Fill", field: "colorButton" }
                ].map((colorItem) => {
                  const fieldKey = colorItem.field as keyof SystemSettings;
                  const value = draft[fieldKey] as string;

                  return (
                    <div key={colorItem.field} className="flex items-center justify-between gap-4 bg-slate-950/30 p-2.5 rounded-xl border border-white/5">
                      <label className="text-slate-300 font-medium">{colorItem.label}</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={value || ""}
                          onChange={(e) => setDraft({ ...draft, [fieldKey]: e.target.value })}
                          className="w-18 bg-slate-900 border border-white/10 text-white p-1 rounded text-center text-[10px] font-mono focus:outline-none"
                        />
                        <div className="w-8 h-8 rounded-lg relative overflow-hidden border border-white/20 shadow shrink-0">
                          <input
                            type="color"
                            value={value || "#000000"}
                            onChange={(e) => setDraft({ ...draft, [fieldKey]: e.target.value })}
                            className="absolute inset-0 scale-150 cursor-pointer border-none p-0 bg-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* COHERENT SYSTEM THEME PREVIEW */}
              <div className="lg:col-span-7 bg-slate-950/60 rounded-2xl border border-white/10 p-5 flex flex-col space-y-4 relative overflow-hidden" id="theme-live-preview">
                <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 font-bold">
                  Live Client Interface Mockup
                </span>
                
                <div 
                  className="rounded-xl border border-white/10 p-4 space-y-4 flex flex-col h-64 text-white relative transition-all overflow-y-auto"
                  style={{ backgroundColor: draft.colorBackground || "#020617" }}
                >
                  {/* Header mock */}
                  <div 
                    className="p-2 border border-white/5 rounded-lg flex justify-between items-center"
                    style={{ backgroundColor: draft.colorHeader || "#0b0f19" }}
                  >
                    <span className="text-[10px] font-bold tracking-widest uppercase">
                      {draft.headerTitle || "GARRISON CINEMA"}
                    </span>
                    <span className="text-[8px] font-mono text-slate-400">
                      {draft.appName || "Cinema Portal"}
                    </span>
                  </div>

                  {/* Body card mock */}
                  <div className="bg-white/5 p-3 rounded-lg border border-white/5 flex-grow space-y-2 flex flex-col justify-between">
                    <div>
                      <h5 className="text-[11px] font-bold uppercase tracking-tight" style={{ color: draft.colorAccent || "#6366f1" }}>
                        Active Showtime Slot
                      </h5>
                      <p className="text-[8px] text-slate-400 mt-1">
                        Row Seat Rules: {draft.cinemaHallName || "HQ Auditorium Screen 1"}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button 
                        type="button" 
                        className="flex-1 py-1.5 text-[8px] font-bold rounded-lg text-white transition-all uppercase tracking-wider"
                        style={{ backgroundColor: draft.colorButton || "#4f46e5" }}
                      >
                        Action Button
                      </button>
                      <button 
                        type="button" 
                        className="flex-1 py-1.5 text-[8px] font-bold rounded-lg bg-white/5 border text-slate-300 hover:bg-white/10 transition-all uppercase tracking-wider"
                        style={{ borderColor: draft.colorPrimary || "#4f46e5" }}
                      >
                        Secondary Option
                      </button>
                    </div>
                  </div>

                  {/* Footer mock */}
                  <div 
                    className="p-1.5 border border-white/5 rounded-lg text-center text-[7px] font-mono text-slate-500 flex items-center justify-center gap-1.5"
                    style={{ backgroundColor: draft.colorFooter || "#070a13" }}
                  >
                    <span>{draft.footerText || "HQ 21 Mountain Division"}</span>
                    <span>•</span>
                    <span>{draft.copyrightText || "© 2026"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 4: SYSTEM CONFIG & MAINTENANCE */}
        {activeSubTab === "system" && (
          <div className="space-y-6 animate-fadeIn" id="brand-tab-system">
            
            {/* SYSTEM BRANDING */}
            <div className="space-y-4">
              <div className="border-b border-white/5 pb-2">
                <h4 className="text-xs font-mono uppercase text-indigo-400 font-bold tracking-widest">
                  System Branding Configuration
                </h4>
                <p className="text-[10px] text-slate-400">
                  Manage core interface titles, logo abbreviation texts, and reservation timers.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="text-slate-300 block">Seat Reservation Hold Timer (seconds)</label>
                  <input
                    type="number"
                    value={draft.holdSeconds ?? 600}
                    onChange={(e) => setDraft({ ...draft, holdSeconds: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 block">Logo Text Abbreviation</label>
                  <input
                    type="text"
                    value={draft.appLogoText || ""}
                    onChange={(e) => setDraft({ ...draft, appLogoText: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 block">App Icon Name (lucide)</label>
                  <select
                    value={draft.appIconName || "film"}
                    onChange={(e) => setDraft({ ...draft, appIconName: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  >
                    <option value="film">Film Reel (default)</option>
                    <option value="shield">Shield Ingress</option>
                    <option value="ticket">Ticket Stamp</option>
                    <option value="video">Video Cam</option>
                    <option value="tv">Television screen</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 block">ASCON Command Hotline</label>
                  <input
                    type="text"
                    value={draft.emergencyNumberAscon || ""}
                    onChange={(e) => setDraft({ ...draft, emergencyNumberAscon: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 block">Civil Security Hotline</label>
                  <input
                    type="text"
                    value={draft.emergencyNumberCivil || ""}
                    onChange={(e) => setDraft({ ...draft, emergencyNumberCivil: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 block">App Primary Header Title</label>
                  <input
                    type="text"
                    value={draft.appHeading || ""}
                    onChange={(e) => setDraft({ ...draft, appHeading: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-slate-300 block">App Primary Sub-Header Subtitle</label>
                  <input
                    type="text"
                    value={draft.appSubheading || ""}
                    onChange={(e) => setDraft({ ...draft, appSubheading: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 block">Secure Login Main Heading</label>
                  <input
                    type="text"
                    value={draft.loginHeading || ""}
                    onChange={(e) => setDraft({ ...draft, loginHeading: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 block">Secure Login Sub-Heading Subtitle</label>
                  <input
                    type="text"
                    value={draft.loginSubheading || ""}
                    onChange={(e) => setDraft({ ...draft, loginSubheading: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* MODULE STATUS CONTROLS */}
            <div className="space-y-4 pt-4 border-t border-white/5">
              <div className="border-b border-white/5 pb-2">
                <h4 className="text-xs font-mono uppercase text-indigo-400 font-bold tracking-widest">
                  Module Status Controls & Toggles
                </h4>
                <p className="text-[10px] text-slate-400">
                  Toggle advanced backend services like dynamic pricing metrics and SMS alert services.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="flex items-center justify-between p-3.5 bg-slate-950/40 border border-white/10 rounded-xl">
                  <div>
                    <span className="font-bold text-white block">Dynamic Pricing Logic</span>
                    <span className="text-slate-400 text-[10px] block mt-0.5">Increases pricing automatically on high demand weekends</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, dynamicPricingEnabled: !draft.dynamicPricingEnabled })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      draft.dynamicPricingEnabled ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-white/10 text-slate-400 border-white/10 hover:bg-white/20 hover:text-white"
                    }`}
                  >
                    {draft.dynamicPricingEnabled ? "ACTIVE" : "INACTIVE"}
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-950/40 border border-white/10 rounded-xl">
                  <div>
                    <span className="font-bold text-white block">SMS Gateway Broadcast</span>
                    <span className="text-slate-400 text-[10px] block mt-0.5">Sends automated booking ticket verification link to users</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, smsNotificationsEnabled: !draft.smsNotificationsEnabled })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      draft.smsNotificationsEnabled ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-white/10 text-slate-400 border-white/10 hover:bg-white/20 hover:text-white"
                    }`}
                  >
                    {draft.smsNotificationsEnabled ? "ACTIVE" : "INACTIVE"}
                  </button>
                </div>
              </div>
            </div>

            {/* MAINTENANCE BRANDING */}
            <div className="space-y-4 pt-4 border-t border-white/5">
              <div className="border-b border-white/5 pb-2">
                <h4 className="text-xs font-mono uppercase text-red-400 font-bold tracking-widest">
                  Maintenance Branding & Controls
                </h4>
                <p className="text-[10px] text-slate-400">
                  Instantly block customer reservation screens and show an editable scheduled maintenance warning banner.
                </p>
              </div>

              <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-red-400 font-bold text-xs">
                    <AlertOctagon size={16} />
                    <span>GLOBAL EMERGENCY SYSTEM MAINTENANCE SWITCH</span>
                  </div>
                  <p className="text-[10px] text-red-300/80 leading-relaxed max-w-xl">
                    Enabling this blocks customer frontends and displays the maintenance warning banner.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, maintenanceMode: !draft.maintenanceMode })}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-all ${
                    draft.maintenanceMode
                      ? "bg-red-600 hover:bg-red-700 text-white shadow"
                      : "bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10"
                  }`}
                >
                  {draft.maintenanceMode ? "Disable Maintenance" : "Trigger Maintenance"}
                </button>
              </div>

              {draft.maintenanceMode && (
                <div className="space-y-1.5 text-xs animate-fadeIn">
                  <label className="text-slate-300 font-semibold block">Custom Emergency Warning Banner Message:</label>
                  <textarea
                    value={draft.maintenanceMessage || ""}
                    onChange={(e) => setDraft({ ...draft, maintenanceMessage: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                    rows={2}
                  />
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
