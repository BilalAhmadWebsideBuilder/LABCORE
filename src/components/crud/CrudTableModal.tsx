"use client";

import { useActionState, useState } from "react";
import { saveLabCatalogItem, type CatalogActionState } from "@/app/actions/catalog";
import { archiveLabItem, type AdminActionState } from "@/app/actions/workspace-admin";

export type CrudField = {
  name: string;
  label: string;
  type?: "text" | "number" | "email" | "date" | "select" | "textarea" | "checkbox";
  options?: { value: string; label: string }[];
  required?: boolean;
  fullWidth?: boolean;
  step?: string;
  tooltip?: string;
};

export type CrudRow = {
  id: string;
  cells: Record<string, string | number | boolean | null | undefined>;
  badges?: { text: string; variant?: "b" | "w" | "" }[];
  raw?: Record<string, unknown>;
};

type CrudTableModalProps = {
  title: string;
  singular: string;
  kind: "test" | "category" | "doctor" | "reagent" | "expense";
  columns: { key: string; label: string; tooltip?: string }[];
  fields: CrudField[];
  rows: CrudRow[];
  canManage?: boolean;
};

const initialCatalogState: CatalogActionState = { error: null, success: null };
const initialAdminState: AdminActionState = { error: null, success: null };

export function CrudTableModal({
  title,
  singular,
  kind,
  columns,
  fields,
  rows,
  canManage = true,
}: CrudTableModalProps) {
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<CrudRow | null>(null);

  const [catalogState, saveAction, isSaving] = useActionState(
    saveLabCatalogItem,
    initialCatalogState
  );
  const [adminState, archiveAction, isArchiving] = useActionState(
    archiveLabItem,
    initialAdminState
  );

  const filteredRows = rows.filter((row) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return Object.values(row.cells).some((val) =>
      val !== null && val !== undefined && String(val).toLowerCase().includes(q)
    );
  });

  function openAdd() {
    setEditingRow(null);
    setIsModalOpen(true);
  }

  function openEdit(row: CrudRow) {
    setEditingRow(row);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingRow(null);
  }

  return (
    <div>
      {/* Messages */}
      {(catalogState.error || adminState.error) && (
        <div
          role="alert"
          className="card p-3 mb-3.5 text-sm rounded-lg"
          style={{ background: "var(--bbg)", color: "var(--bad)", borderColor: "var(--bad)" }}
        >
          {catalogState.error || adminState.error}
        </div>
      )}
      {(catalogState.success || adminState.success) && (
        <div
          role="status"
          className="card p-3 mb-3.5 text-sm rounded-lg"
          style={{ background: "var(--wbg)", color: "var(--success)" }}
        >
          {catalogState.success || adminState.success}
        </div>
      )}

      {/* Toolbar */}
      <div className="tb">
        <input
          type="search"
          placeholder={`Search ${title}…`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {canManage && (
          <button type="button" className="btn" onClick={openAdd}>
            ＋ Add {singular}
          </button>
        )}
      </div>

      {/* Table Card */}
      <div className="card">
        {filteredRows.length > 0 ? (
          <div className="w">
            <table className="proto-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.key}>
                      {col.tooltip ? (
                        <span title={col.tooltip} className="cursor-help">
                          {col.label} ⓘ
                        </span>
                      ) : (
                        col.label
                      )}
                    </th>
                  ))}
                  {canManage && <th style={{ width: 90 }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={row.id}>
                    {columns.map((col) => {
                      const val = row.cells[col.key];
                      const badges = col.key === columns[0].key ? row.badges : undefined;
                      return (
                        <td key={col.key}>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{val !== null && val !== undefined ? String(val) : "–"}</span>
                            {badges?.map((b, idx) => (
                              <span key={idx} className={`bd ${b.variant || ""}`}>
                                {b.text}
                              </span>
                            ))}
                          </div>
                        </td>
                      );
                    })}
                    {canManage && (
                      <td>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            className="btn g s ib"
                            title="Edit"
                            aria-label="Edit"
                            onClick={() => openEdit(row)}
                          >
                            ✏️
                          </button>
                          <form
                            action={archiveAction}
                            onSubmit={(e) => {
                              if (!confirm(`Move ${singular.toLowerCase()} to Trash Bin?`)) {
                                e.preventDefault();
                              }
                            }}
                          >
                            <input type="hidden" name="kind" value={kind} />
                            <input type="hidden" name="id" value={row.id} />
                            <button
                              type="submit"
                              className="btn d s ib"
                              title="Move to Trash"
                              aria-label="Delete"
                              disabled={isArchiving}
                            >
                              🗑️
                            </button>
                          </form>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="em">Nothing found. Use the Add button to create one.</div>
        )}
      </div>

      {/* Modal Dialog (Overlay + Paper Form) */}
      {isModalOpen && (
        <div
          className="ov"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="pap fm">
            <div className="mh">
              <h3>{editingRow ? `Edit ${singular}` : `Add ${singular}`}</h3>
              <button
                type="button"
                className="btn g s"
                aria-label="Close"
                onClick={closeModal}
              >
                ✕
              </button>
            </div>

            <form
              action={async (formData) => {
                await saveAction(formData);
                closeModal();
              }}
            >
              <input type="hidden" name="kind" value={kind} />
              {editingRow && <input type="hidden" name="id" value={editingRow.id} />}

              <div className="fg">
                {fields.map((field) => {
                  const rawVal = editingRow
                    ? (editingRow.cells[field.name] ??
                        editingRow.raw?.[field.name] ??
                        "")
                    : "";

                  if (field.type === "select") {
                    return (
                      <div key={field.name} className={field.fullWidth ? "full" : ""}>
                        <label htmlFor={`f_${field.name}`}>
                          {field.label}
                          {field.required && " *"}
                        </label>
                        <select
                          id={`f_${field.name}`}
                          name={field.name}
                          defaultValue={String(rawVal)}
                          required={field.required}
                        >
                          {field.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }

                  if (field.type === "textarea") {
                    return (
                      <div key={field.name} className="full">
                        <label htmlFor={`f_${field.name}`}>
                          {field.label}
                          {field.required && " *"}
                        </label>
                        <textarea
                          id={`f_${field.name}`}
                          name={field.name}
                          defaultValue={String(rawVal)}
                          rows={2}
                          required={field.required}
                        />
                      </div>
                    );
                  }

                  if (field.type === "checkbox") {
                    return (
                      <div key={field.name} className={field.fullWidth ? "full" : ""}>
                        <label className="flex items-center gap-2 cursor-pointer mt-5">
                          <input
                            type="checkbox"
                            name={field.name}
                            value="true"
                            defaultChecked={rawVal === true || rawVal === "true"}
                            className="!w-4 !h-4"
                          />
                          <span className="text-sm font-medium">{field.label}</span>
                        </label>
                      </div>
                    );
                  }

                  return (
                    <div key={field.name} className={field.fullWidth ? "full" : ""}>
                      <label htmlFor={`f_${field.name}`}>
                        {field.label}
                        {field.required && " *"}
                      </label>
                      <input
                        id={`f_${field.name}`}
                        name={field.name}
                        type={field.type || "text"}
                        defaultValue={String(rawVal)}
                        step={field.step}
                        required={field.required}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mf">
                <button type="button" className="btn g" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn" disabled={isSaving}>
                  {isSaving
                    ? "Saving…"
                    : editingRow
                    ? "Save changes"
                    : `Create ${singular}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
