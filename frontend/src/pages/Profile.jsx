import { useEffect, useState } from "react";
import { KeyRound, Mail, MapPin, Phone, Save, ShieldCheck, User } from "lucide-react";
import { authApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { dateOnly, initials, money, roleLabel } from "../utils/format.js";
import Spinner from "../components/Spinner.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

export default function Profile() {
  const { user, updateProfile, refreshUser } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    address: user?.address || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    if (user) {
      setProfile({ fullName: user.fullName || "", phone: user.phone || "", address: user.address || "" });
    }
  }, [user]);

  useEffect(() => {
    refreshUser().catch(() => {});
  }, [refreshUser]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileError("");
    if (!profile.fullName.trim()) {
      setProfileError("Full name is required.");
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        fullName: profile.fullName.trim(),
        phone: profile.phone.trim() || undefined,
        address: profile.address.trim() || undefined,
      });
      toast.success("Profile updated.");
    } catch (err) {
      const message = getErrorMessage(err);
      setProfileError(message);
      toast.error(message);
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordError("");
    if (passwords.newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }
    if (passwords.newPassword !== passwords.confirm) {
      setPasswordError("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: "", newPassword: "", confirm: "" });
      toast.success("Password changed successfully.");
    } catch (err) {
      const message = getErrorMessage(err);
      setPasswordError(message);
      toast.error(message);
    } finally {
      setSavingPassword(false);
    }
  };

  if (!user) return null;

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Account</span>
            <h1>My profile</h1>
            <p>Keep your contact details current so we can reach you about pickups and payments.</p>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: "start" }}>
          <div className="stack">
            <div className="card">
              <div className="card__header">
                <span className="card__title">Personal information</span>
                <StatusBadge status={user.active ? "PAID" : "REJECTED"} label={user.active ? "Active" : "Inactive"} />
              </div>
              <div className="card__body">
                <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 20 }}>
                  <span className="avatar avatar--lg">{initials(user.fullName)}</span>
                  <div>
                    <h3 style={{ fontSize: 20 }}>{user.fullName}</h3>
                    <span className="help">{roleLabel(user.role)} · joined {dateOnly(user.createdAt)}</span>
                  </div>
                </div>
                <form className="stack" onSubmit={saveProfile}>
                  <div className="field">
                    <label className="label" htmlFor="profile-name">Full name</label>
                    <div className="input-group">
                      <User size={16} />
                      <input
                        id="profile-name"
                        className="input"
                        value={profile.fullName}
                        onChange={(event) => setProfile((current) => ({ ...current, fullName: event.target.value }))}
                        maxLength={120}
                        required
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="profile-email">Email address</label>
                    <div className="input-group">
                      <Mail size={16} />
                      <input id="profile-email" className="input" value={user.email} readOnly style={{ background: "#f7f2ec" }} />
                    </div>
                    <span className="help">Contact an administrator to change your email address.</span>
                  </div>
                  <div className="form-grid">
                    <div className="field">
                      <label className="label" htmlFor="profile-phone">Mobile number</label>
                      <div className="input-group">
                        <Phone size={16} />
                        <input
                          id="profile-phone"
                          className="input"
                          value={profile.phone}
                          onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))}
                          maxLength={30}
                          placeholder="09xx xxx xxxx"
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="profile-address">Address</label>
                      <div className="input-group">
                        <MapPin size={16} />
                        <input
                          id="profile-address"
                          className="input"
                          value={profile.address}
                          onChange={(event) => setProfile((current) => ({ ...current, address: event.target.value }))}
                          maxLength={255}
                          placeholder="Barangay, city"
                        />
                      </div>
                    </div>
                  </div>
                  {profileError && <p className="error-text">{profileError}</p>}
                  <button type="submit" className="btn btn--primary" disabled={savingProfile}>
                    {savingProfile ? <Spinner /> : <Save size={16} />} Save changes
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="stack">
            <div className="card">
              <div className="card__header">
                <span className="card__title">Account snapshot</span>
                <ShieldCheck size={17} color="var(--success)" />
              </div>
              <div className="card__body stack stack--sm">
                <div className="summary-row">
                  <span>Role</span>
                  <strong>{roleLabel(user.role)}</strong>
                </div>
                <div className="summary-row">
                  <span>Status</span>
                  <strong>{user.active ? "Active" : "Deactivated"}</strong>
                </div>
                <div className="summary-row">
                  <span>Orders placed</span>
                  <span>{user.orderCount ?? "—"}</span>
                </div>
                <div className="summary-row">
                  <span>Total spent</span>
                  <span>{user.totalSpent !== null && user.totalSpent !== undefined ? money(user.totalSpent) : "—"}</span>
                </div>
                <div className="summary-row">
                  <span>Member since</span>
                  <span>{dateOnly(user.createdAt)}</span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card__header">
                <span className="card__title">Change password</span>
                <KeyRound size={17} />
              </div>
              <div className="card__body">
                <form className="stack" onSubmit={savePassword}>
                  <div className="field">
                    <label className="label" htmlFor="current-password">Current password</label>
                    <input
                      id="current-password"
                      type="password"
                      className="input"
                      value={passwords.currentPassword}
                      onChange={(event) =>
                        setPasswords((current) => ({ ...current, currentPassword: event.target.value }))
                      }
                      autoComplete="current-password"
                      required
                    />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="new-password">New password</label>
                    <input
                      id="new-password"
                      type="password"
                      className="input"
                      value={passwords.newPassword}
                      onChange={(event) =>
                        setPasswords((current) => ({ ...current, newPassword: event.target.value }))
                      }
                      minLength={6}
                      maxLength={72}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="confirm-password">Confirm new password</label>
                    <input
                      id="confirm-password"
                      type="password"
                      className="input"
                      value={passwords.confirm}
                      onChange={(event) => setPasswords((current) => ({ ...current, confirm: event.target.value }))}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                  {passwordError && <p className="error-text">{passwordError}</p>}
                  <button type="submit" className="btn btn--outline" disabled={savingPassword}>
                    {savingPassword ? <Spinner /> : <KeyRound size={16} />} Update password
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
