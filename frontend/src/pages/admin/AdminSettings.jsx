import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Save, Settings } from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateTime, titleCase } from "../../utils/format.js";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";

const GROUP_LABELS = {
  shop: "Shop profile",
  gcash: "GCash payment details",
  order: "Order rules",
  inventory: "Inventory defaults",
};

const GROUP_ORDER = ["shop", "gcash", "order", "inventory"];

const prettyKey = (key) => {
  const [, ...rest] = key.split(".");
  return titleCase(rest.join("."));
};

export default function AdminSettings() {
  const toast = useToast();
  const [settings, setSettings] = useState([]);
  const [draft, setDraft] = useState({});
  const [original, setOriginal] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const rows = await adminApi.settings();
      const list = Array.isArray(rows) ? rows : [];
      const values = {};
      list.forEach((setting) => {
        values[setting.settingKey] = setting.settingValue ?? "";
      });
      setSettings(list);
      setDraft(values);
      setOriginal(values);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const groups = useMemo(() => {
    const map = new Map();
    settings.forEach((setting) => {
      const prefix = setting.settingKey.split(".")[0];
      if (!map.has(prefix)) map.set(prefix, []);
      map.get(prefix).push(setting);
    });
    return [...map.entries()].sort(
      ([a], [b]) => (GROUP_ORDER.indexOf(a) + 1 || 99) - (GROUP_ORDER.indexOf(b) + 1 || 99)
    );
  }, [settings]);

  const changes = useMemo(() => {
    const result = {};
    Object.keys(draft).forEach((key) => {
      if ((draft[key] ?? "") !== (original[key] ?? "")) result[key] = draft[key];
    });
    return result;
  }, [draft, original]);

  const update = (key, value) => setDraft((current) => ({ ...current, [key]: value }));

  const reset = () => {
    setDraft(original);
    toast.info("Unsaved changes were reverted.");
  };

  const save = async (event) => {
    event.preventDefault();
    if (Object.keys(changes).length === 0) {
      toast.info("There are no changes to save.");
      return;
    }
    setSaving(true);
    try {
      await adminApi.updateSettings({ settings: changes });
      toast.success(`${Object.keys(changes).length} setting(s) saved.`);
      await load(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Configuration</span>
          <h1>Shop settings</h1>
          <p>These values feed the storefront, checkout GCash instructions, and pickup messaging.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="loading-screen">
          <div>
            <Spinner large />
            <span>Loading shop settings...</span>
          </div>
        </div>
      ) : settings.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Settings}
            title="No settings found"
            message="Seed the system_settings table or add settings through the API."
          />
        </div>
      ) : (
        <form onSubmit={save} className="stack">
          {groups.map(([prefix, group]) => (
            <div key={prefix} className="card">
              <div className="card__header">
                <div>
                  <span className="card__title">
                    {GROUP_LABELS[prefix] || titleCase(prefix)}
                  </span>
                  <span className="card__subtitle">{group.length} setting(s)</span>
                </div>
                <span className="badge badge--neutral">{prefix}.*</span>
              </div>
              <div className="card__body">
                <div className="settings-list">
                  {group.map((setting) => (
                    <div key={setting.settingKey} className="setting-item">
                      <label htmlFor={`setting-${setting.id}`}>
                        {prettyKey(setting.settingKey)}
                        <small>{setting.description || setting.settingKey}</small>
                        {setting.updatedAt && <small>Updated {dateTime(setting.updatedAt)}</small>}
                      </label>
                      {String(setting.settingValue || "").length > 80 ||
                      setting.settingKey.includes("instructions") ? (
                        <textarea
                          id={`setting-${setting.id}`}
                          className="textarea"
                          value={draft[setting.settingKey] ?? ""}
                          onChange={(event) => update(setting.settingKey, event.target.value)}
                        />
                      ) : (
                        <input
                          id={`setting-${setting.id}`}
                          className="input"
                          value={draft[setting.settingKey] ?? ""}
                          onChange={(event) => update(setting.settingKey, event.target.value)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}

          <div className="split card" style={{ padding: "16px 20px" }}>
            <div>
              <strong style={{ fontSize: 13.5 }}>
                {Object.keys(changes).length === 0
                  ? "All settings are saved"
                  : `${Object.keys(changes).length} unsaved change(s)`}
              </strong>
              <div className="help">Saving is logged in the system activity trail.</div>
            </div>
            <div className="table-actions">
              <button type="button" className="btn btn--ghost" onClick={reset} disabled={saving || Object.keys(changes).length === 0}>
                Revert
              </button>
              <button type="submit" className="btn btn--primary" disabled={saving || Object.keys(changes).length === 0}>
                {saving ? <Spinner /> : <Save size={16} />} Save settings
              </button>
            </div>
          </div>
        </form>
      )}
    </>
  );
}
