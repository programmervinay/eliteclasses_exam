import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  User,
  Phone,
  GraduationCap,
  School,
  Check,
  AlertCircle,
  Loader2,
  Camera,
  Trash2,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { uploadAvatarImage } from '../../utils/imageUpload';
import { UserAvatar } from '../common/UserAvatar';
import { AvatarCropModal } from '../common/AvatarCropModal';
import type { StudentClass } from '../../types/database';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, profile, isAdmin, updateProfile, updatePassword } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');

  // Profile fields
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [studentClass, setStudentClass] = useState<StudentClass>(profile?.class || '10th');
  const [schoolName, setSchoolName] = useState(profile?.school_name || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url || null);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState(false);

  // Change-password fields (Step 1: confirm current, Step 2: write new password twice)
  const [currentPassword, setCurrentPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [isCurrentVerified, setIsCurrentVerified] = useState(false);
  const [verifyingCurrent, setVerifyingCurrent] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmNewPwd, setShowConfirmNewPwd] = useState(false);
  const [updatingPwd, setUpdatingPwd] = useState(false);
  const [pwdErrorMsg, setPwdErrorMsg] = useState<string | null>(null);
  const [pwdSuccessMsg, setPwdSuccessMsg] = useState(false);

  useEffect(() => {
    if (isOpen && profile) {
      setActiveTab('profile');
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setStudentClass(profile.class || '10th');
      setSchoolName(profile.school_name || '');
      setAvatarUrl(profile.avatar_url || null);
      setCropImageSrc(null);
      setErrorMsg(null);
      setSuccessMsg(false);

      setCurrentPassword('');
      setShowCurrentPwd(false);
      setIsCurrentVerified(false);
      setNewPassword('');
      setConfirmNewPassword('');
      setShowNewPwd(false);
      setShowConfirmNewPwd(false);
      setPwdErrorMsg(null);
      setPwdSuccessMsg(false);
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please select a JPG, PNG, or WebP image for your profile photo.');
      return;
    }

    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result) {
        setCropImageSrc(String(reader.result));
      }
    };
    reader.onerror = () => setErrorMsg('Could not read the selected image.');
    reader.readAsDataURL(file);
  };

  const handleCropConfirmed = async (croppedFile: File) => {
    setCropImageSrc(null);
    if (!user) return;

    setUploadingPhoto(true);
    setErrorMsg(null);
    try {
      const uploadedUrl = await uploadAvatarImage(croppedFile, user.id);
      setAvatarUrl(uploadedUrl);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not upload profile photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(false);

    if (!fullName.trim()) {
      setErrorMsg('Full name cannot be empty.');
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSaving(true);
    const { error } = await updateProfile({
      fullName: fullName.trim(),
      phone: cleanPhone,
      studentClass,
      schoolName: schoolName.trim() || undefined,
      avatarUrl,
    });
    setSaving(false);

    if (error) {
      setErrorMsg(error.message || 'Failed to update profile.');
    } else {
      setSuccessMsg(true);
      setTimeout(() => {
        setSuccessMsg(false);
        onClose();
      }, 900);
    }
  };

  const handleVerifyCurrentPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdErrorMsg(null);
    setPwdSuccessMsg(false);

    if (!user?.email) {
      setPwdErrorMsg('Could not find your account email. Please sign in again.');
      return;
    }

    if (!currentPassword) {
      setPwdErrorMsg('Please enter your current password.');
      return;
    }

    setVerifyingCurrent(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });
    setVerifyingCurrent(false);

    if (error) {
      setPwdErrorMsg('Current password is incorrect. Please try again.');
      return;
    }

    setIsCurrentVerified(true);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdErrorMsg(null);
    setPwdSuccessMsg(false);

    if (newPassword.length < 6) {
      setPwdErrorMsg('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPwdErrorMsg('New passwords do not match. Please enter the same password twice.');
      return;
    }

    if (newPassword === currentPassword) {
      setPwdErrorMsg('New password must be different from your current password.');
      return;
    }

    setUpdatingPwd(true);
    const { error } = await updatePassword(newPassword);
    setUpdatingPwd(false);

    if (error) {
      setPwdErrorMsg(error.message || 'Could not update password. Please try again.');
      return;
    }

    setPwdSuccessMsg(true);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setIsCurrentVerified(false);
    setTimeout(() => {
      setPwdSuccessMsg(false);
      onClose();
    }, 1100);
  };

  const isBusy = saving || uploadingPhoto || verifyingCurrent || updatingPwd;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#031427]/75 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-md rounded-xl bg-white dark:bg-[#0B1C30] p-6 sm:p-7 shadow-2xl border border-[#E1BFBB] dark:border-[#26364A] my-6">
        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close profile editor"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-4">
          <h3 className="text-xl font-bold text-[#0B1C30] dark:text-[#D3E4FE]">
            {isAdmin ? 'Teacher Profile' : 'Student Profile'}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#E1BFBB]/80">
            {activeTab === 'profile'
              ? 'Update your profile photo, name, class, and contact details'
              : 'Confirm your current password to set a new one'}
          </p>
        </div>

        {/* Profile / Password Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 mb-5 rounded-lg bg-[#EFF4FF] dark:bg-[#102034] border border-[#E1BFBB]/60 dark:border-[#26364A]">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setActiveTab('profile');
              setPwdErrorMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
              activeTab === 'profile'
                ? 'bg-white dark:bg-[#1B2B3F] text-[#760009] dark:text-[#FFB4AC] shadow-sm'
                : 'text-[#59413E] dark:text-[#D3E4FE]/70 hover:text-[#0B1C30] dark:hover:text-white'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setActiveTab('password');
              setErrorMsg(null);
              setSuccessMsg(false);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
              activeTab === 'password'
                ? 'bg-white dark:bg-[#1B2B3F] text-[#760009] dark:text-[#FFB4AC] shadow-sm'
                : 'text-[#59413E] dark:text-[#D3E4FE]/70 hover:text-[#0B1C30] dark:hover:text-white'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Change Password</span>
          </button>
        </div>

        {activeTab === 'profile' ? (
          <>
            {/* Profile Photo Uploader */}
        <div className="flex flex-col items-center gap-3 mb-5 pb-5 border-b border-[#E1BFBB]/50 dark:border-[#26364A]">
          <div className="relative">
            <UserAvatar name={fullName || profile?.full_name} avatarUrl={avatarUrl} size="xl" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto || saving}
              aria-label="Upload profile photo"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#760009] text-white border-2 border-white dark:border-[#0B1C30] shadow-md hover:bg-[#991B1B] transition-colors disabled:opacity-50"
            >
              {uploadingPhoto ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="hidden"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto || saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF4FF] dark:bg-[#1B2B3F] border border-[#E1BFBB]/70 dark:border-[#26364A] px-3 py-1.5 text-xs font-semibold text-[#006399] dark:text-[#94CCFF] hover:bg-[#E5EEFF] dark:hover:bg-[#26364A] transition-colors disabled:opacity-50"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{uploadingPhoto ? 'Uploading...' : avatarUrl ? 'Change Photo' : 'Add Photo'}</span>
            </button>

            {avatarUrl && (
              <button
                type="button"
                onClick={() => setAvatarUrl(null)}
                disabled={uploadingPhoto || saving}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 px-2.5 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-400">JPG, PNG, or WebP • Auto-compressed</span>
        </div>

        {errorMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-[#FFDAD6] dark:bg-[#93000A]/40 p-3 text-xs font-medium text-[#93000A] dark:text-[#FFDAD6] border border-[#BA1A1A]/30">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-[#DCFCE7] dark:bg-emerald-950/50 p-3 text-xs font-medium text-[#14532D] dark:text-emerald-300 border border-[#15803D]/30">
            <Check className="h-4 w-4 shrink-0" />
            <span>Profile saved successfully!</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] mb-1">
              Full Name *
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-4 py-2 text-xs text-[#0B1C30] dark:text-[#D3E4FE] focus:border-[#006399] focus:outline-none focus:ring-2 focus:ring-[#006399]/20"
              />
            </div>
          </div>

          {/* Class */}
          {!isAdmin && (
            <div>
              <label className="block text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] mb-1">
                Standard / Class *
              </label>
              <div className="relative">
                <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <select
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value as StudentClass)}
                  className="w-full rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-4 py-2 text-xs text-[#0B1C30] dark:text-[#D3E4FE] focus:border-[#006399] focus:outline-none focus:ring-2 focus:ring-[#006399]/20"
                >
                  <option value="4th">Class 4th</option>
                  <option value="5th">Class 5th</option>
                  <option value="6th">Class 6th</option>
                  <option value="7th">Class 7th</option>
                  <option value="8th">Class 8th</option>
                  <option value="9th">Class 9th</option>
                  <option value="10th">Class 10th</option>
                </select>
              </div>
            </div>
          )}

          {/* Mobile Number */}
          <div>
            <label className="block text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] mb-1">
              10-Digit Mobile Number *
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                required
                placeholder="9876543210"
                className="w-full rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-4 py-2 text-xs font-mono text-[#0B1C30] dark:text-[#D3E4FE] focus:border-[#006399] focus:outline-none focus:ring-2 focus:ring-[#006399]/20"
              />
            </div>
          </div>

          {/* School Name */}
          <div>
            <label className="block text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] mb-1">
              School / Institution Name
            </label>
            <div className="relative">
              <School className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Enter school name (optional)"
                className="w-full rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-4 py-2 text-xs text-[#0B1C30] dark:text-[#D3E4FE] focus:border-[#006399] focus:outline-none focus:ring-2 focus:ring-[#006399]/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E1BFBB]/50 dark:border-[#26364A]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || uploadingPhoto}
              className="rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-white dark:bg-[#102034] px-4 py-2 text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#760009] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#991B1B] transition-colors disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
          </>
        ) : (
          /* Change Password Tab: Step 1 Confirm Current → Step 2 Enter New Twice */
          <div className="space-y-4">
            {user?.email && (
              <div className="rounded-lg bg-[#EFF4FF] dark:bg-[#102034] border border-[#E1BFBB]/60 dark:border-[#26364A] px-3.5 py-2.5 text-xs flex items-center justify-between gap-2">
                <span className="truncate text-[#59413E] dark:text-[#D3E4FE]/80">
                  Account: <strong className="font-semibold text-[#0B1C30] dark:text-white">{user.email}</strong>
                </span>
                {isCurrentVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-[#14532D] dark:text-emerald-300 shrink-0">
                    <ShieldCheck className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>
            )}

            {pwdErrorMsg && (
              <div className="flex items-center gap-2 rounded-lg bg-[#FFDAD6] dark:bg-[#93000A]/40 p-3 text-xs font-medium text-[#93000A] dark:text-[#FFDAD6] border border-[#BA1A1A]/30">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{pwdErrorMsg}</span>
              </div>
            )}

            {pwdSuccessMsg && (
              <div className="flex items-center gap-2 rounded-lg bg-[#DCFCE7] dark:bg-emerald-950/50 p-3 text-xs font-medium text-[#14532D] dark:text-emerald-300 border border-[#15803D]/30">
                <Check className="h-4 w-4 shrink-0" />
                <span>Password updated successfully!</span>
              </div>
            )}

            {!isCurrentVerified ? (
              <form onSubmit={handleVerifyCurrentPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] mb-1">
                    Current Password *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={showCurrentPwd ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        if (pwdErrorMsg) setPwdErrorMsg(null);
                      }}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your current password"
                      className="w-full rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-10 py-2.5 text-xs text-[#0B1C30] dark:text-[#D3E4FE] focus:border-[#006399] focus:outline-none focus:ring-2 focus:ring-[#006399]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                      aria-label={showCurrentPwd ? 'Hide current password' : 'Show current password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1C30] dark:hover:text-white"
                    >
                      {showCurrentPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <Link
                    to="/reset-password"
                    onClick={onClose}
                    className="text-[11px] font-semibold text-[#006399] dark:text-[#94CCFF] hover:underline"
                  >
                    Forgot current password? Reset via Email OTP
                  </Link>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E1BFBB]/50 dark:border-[#26364A]">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={verifyingCurrent}
                    className="rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-white dark:bg-[#102034] px-4 py-2 text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={verifyingCurrent || !currentPassword}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#760009] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#991B1B] transition-colors disabled:opacity-50"
                  >
                    {verifyingCurrent && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{verifyingCurrent ? 'Confirming...' : 'Confirm Current Password'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] mb-1">
                    New Password *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={showNewPwd ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (pwdErrorMsg) setPwdErrorMsg(null);
                      }}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-10 py-2.5 text-xs text-[#0B1C30] dark:text-[#D3E4FE] focus:border-[#006399] focus:outline-none focus:ring-2 focus:ring-[#006399]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd(!showNewPwd)}
                      aria-label={showNewPwd ? 'Hide new password' : 'Show new password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1C30] dark:hover:text-white"
                    >
                      {showNewPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] mb-1">
                    Confirm New Password *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={showConfirmNewPwd ? 'text' : 'password'}
                      value={confirmNewPassword}
                      onChange={(e) => {
                        setConfirmNewPassword(e.target.value);
                        if (pwdErrorMsg) setPwdErrorMsg(null);
                      }}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      className="w-full rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-10 py-2.5 text-xs text-[#0B1C30] dark:text-[#D3E4FE] focus:border-[#006399] focus:outline-none focus:ring-2 focus:ring-[#006399]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmNewPwd(!showConfirmNewPwd)}
                      aria-label={showConfirmNewPwd ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1C30] dark:hover:text-white"
                    >
                      {showConfirmNewPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmNewPassword.length > 0 && newPassword !== confirmNewPassword && (
                    <p className="mt-1 text-[11px] font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                      Passwords do not match yet.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E1BFBB]/50 dark:border-[#26364A]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCurrentVerified(false);
                      setNewPassword('');
                      setConfirmNewPassword('');
                      setPwdErrorMsg(null);
                    }}
                    disabled={updatingPwd}
                    className="rounded-lg border border-[#E1BFBB] dark:border-[#26364A] bg-white dark:bg-[#102034] px-4 py-2 text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={updatingPwd}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#760009] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#991B1B] transition-colors disabled:opacity-50"
                  >
                    {updatingPwd && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{updatingPwd ? 'Updating...' : 'Update Password'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
      {cropImageSrc && (
        <AvatarCropModal
          imageSrc={cropImageSrc}
          onCancel={() => setCropImageSrc(null)}
          onConfirm={handleCropConfirmed}
        />
      )}
    </div>,
    document.body
  );
};
