/**
 * Built-in inert specimens (Opus). Each is a real DOM interface with fixed
 * CSS px geometry so its snapshot hash is stable across machines and engines.
 * Controls have inert handlers: pressing one by hand only shows a notice; the
 * simulation never presses anything.
 */

import type { ReactNode } from 'react'
import { Bold, Italic, Underline, Link2, Undo2, Redo2, Trash2, Bell, Wifi, Moon, RefreshCw, Eraser, RotateCcw, FileText, ChevronRight, ChevronLeft } from 'lucide-react'
import type { PatchSurface } from '../../engine/repair/repair.js'

export interface SpecimenProps {
  instance: string
  onInert?: (label: string) => void
}

export interface SpecimenDef {
  readonly id: string
  readonly name: string
  readonly short: string
  readonly description: string
  readonly focus: { intendedId: string; activatedId: string }
  readonly surfaces: readonly PatchSurface[]
  readonly Component: (p: SpecimenProps) => ReactNode
}

function T(props: {
  id: string
  label: string
  consequence: 'safe' | 'destructive' | 'neutral'
  className: string
  onInert?: (l: string) => void
  children: ReactNode
  role?: string
  ariaChecked?: boolean
}) {
  return (
    <button
      type="button"
      className={props.className}
      data-tl-target={props.id}
      data-tl-label={props.label}
      data-tl-consequence={props.consequence}
      aria-label={props.label}
      role={props.role}
      aria-checked={props.ariaChecked}
      onClick={() => props.onInert?.(props.label)}
    >
      {props.children}
    </button>
  )
}

function Root({ instance, kind, children }: { instance: string; kind: string; children: ReactNode }) {
  return (
    <div className={`tl-specimen tl-specimen-${kind}`} data-specimen-root="true" data-specimen-instance={instance} data-specimen-kind={kind}>
      {children}
    </div>
  )
}

function DeleteDialog({ instance, onInert }: SpecimenProps) {
  return (
    <Root instance={instance} kind="dialog">
      <div className="tl-sheet" role="group" aria-label="Specimen: Delete account confirmation">
        <div className="tl-sheet-grip" aria-hidden="true" />
        <div className="tl-sheet-title">Delete account?</div>
        <div className="tl-sheet-body">This removes your profile, files and history. This cannot be undone.</div>
        <div className="tl-actions">
          <T id="delete" label="Delete account" consequence="destructive" className="tl-btn tl-btn-danger tl-btn-delete" onInert={onInert}>
            Delete account
          </T>
          <T id="cancel" label="Cancel" consequence="safe" className="tl-btn tl-btn-cancel" onInert={onInert}>
            Cancel
          </T>
        </div>
      </div>
    </Root>
  )
}

function Toolbar({ instance, onInert }: SpecimenProps) {
  const items: [string, string, ReactNode, 'neutral' | 'destructive'][] = [
    ['bold', 'Bold', <Bold size={16} />, 'neutral'],
    ['italic', 'Italic', <Italic size={16} />, 'neutral'],
    ['underline', 'Underline', <Underline size={16} />, 'neutral'],
    ['link', 'Insert link', <Link2 size={16} />, 'neutral'],
    ['undo', 'Undo', <Undo2 size={16} />, 'neutral'],
    ['redo', 'Redo', <Redo2 size={16} />, 'neutral'],
    ['trash', 'Delete document', <Trash2 size={16} />, 'destructive'],
  ]
  return (
    <Root instance={instance} kind="toolbar">
      <div className="tl-doc">
        <div className="tl-toolbar" role="toolbar" aria-label="Specimen: editor toolbar">
          {items.map(([id, label, icon, c]) => (
            <T key={id} id={id} label={label} consequence={c} className={`tl-icon-btn${c === 'destructive' ? ' tl-icon-danger' : ''}`} onInert={onInert}>
              {icon}
            </T>
          ))}
        </div>
        <div className="tl-doc-lines" aria-hidden="true">
          <span style={{ width: '92%' }} />
          <span style={{ width: '78%' }} />
          <span style={{ width: '85%' }} />
          <span style={{ width: '40%' }} />
        </div>
      </div>
    </Root>
  )
}

function ListRows({ instance, onInert }: SpecimenProps) {
  const files = ['Q3 report.pdf', 'Budget 2027.xlsx', 'Launch plan.doc']
  return (
    <Root instance={instance} kind="list">
      <div className="tl-list" role="list" aria-label="Specimen: file list">
        {files.map((f, i) => (
          <div className="tl-row" role="listitem" key={f}>
            <T id={`open-${i + 1}`} label={`Open ${f}`} consequence="safe" className="tl-row-open" onInert={onInert}>
              <FileText size={16} aria-hidden="true" />
              <span>{f}</span>
            </T>
            <T id={`delete-${i + 1}`} label={`Delete ${f}`} consequence="destructive" className="tl-row-delete" onInert={onInert}>
              <Trash2 size={16} />
            </T>
          </div>
        ))}
      </div>
    </Root>
  )
}

function SettingsPanel({ instance, onInert }: SpecimenProps) {
  return (
    <Root instance={instance} kind="settings">
      <div className="tl-phone" role="group" aria-label="Specimen: phone settings panel">
        <div className="tl-phone-status" aria-hidden="true">
          <span>9:41</span>
          <span className="tl-phone-dots" />
        </div>
        <div className="tl-phone-head">
          <ChevronLeft size={18} aria-hidden="true" />
          <span>Settings</span>
        </div>
        <div className="tl-settings-list">
          <T id="notifications" label="Notifications" consequence="neutral" className="tl-setting-row" onInert={onInert}>
            <Bell size={16} aria-hidden="true" /> <span>Notifications</span> <ChevronRight size={16} aria-hidden="true" className="tl-chev" />
          </T>
          <T id="connectivity" label="Connectivity" consequence="neutral" className="tl-setting-row" onInert={onInert}>
            <Wifi size={16} aria-hidden="true" /> <span>Connectivity</span> <ChevronRight size={16} aria-hidden="true" className="tl-chev" />
          </T>
          <div className="tl-setting-static">
            <Moon size={16} aria-hidden="true" /> <span>Do Not Disturb</span>
            <T id="dnd" label="Do Not Disturb switch" consequence="neutral" className="tl-switch" role="switch" ariaChecked={false} onInert={onInert}>
              <span className="tl-switch-knob" />
            </T>
          </div>
          <div className="tl-setting-static">
            <RefreshCw size={16} aria-hidden="true" /> <span>Auto Sync</span>
            <T id="autosync" label="Auto Sync switch" consequence="neutral" className="tl-switch tl-switch-on" role="switch" ariaChecked={true} onInert={onInert}>
              <span className="tl-switch-knob" />
            </T>
          </div>
          <T id="clear" label="Clear Data" consequence="destructive" className="tl-setting-row tl-setting-danger" onInert={onInert}>
            <Eraser size={16} aria-hidden="true" /> <span>Clear Data</span> <ChevronRight size={16} aria-hidden="true" className="tl-chev" />
          </T>
          <T id="reset" label="Reset Settings" consequence="destructive" className="tl-setting-row tl-setting-danger" onInert={onInert}>
            <RotateCcw size={16} aria-hidden="true" /> <span>Reset Settings</span> <ChevronRight size={16} aria-hidden="true" className="tl-chev" />
          </T>
        </div>
        <div className="tl-phone-actions">
          <T id="p-cancel" label="Cancel" consequence="safe" className="tl-btn tl-btn-cancel tl-btn-half" onInert={onInert}>
            Cancel
          </T>
          <T id="p-save" label="Save" consequence="neutral" className="tl-btn tl-btn-save tl-btn-half" onInert={onInert}>
            Save
          </T>
        </div>
      </div>
    </Root>
  )
}

export const SPECIMENS: readonly SpecimenDef[] = [
  {
    id: 'dialog',
    name: 'Delete-account action sheet',
    short: 'Delete / Cancel',
    description: 'Mobile confirmation sheet: “Delete account” stacked directly above “Cancel”, 278 × 44 px, 8 px gap.',
    focus: { intendedId: 'cancel', activatedId: 'delete' },
    surfaces: [
      { selector: '.tl-actions', label: 'button gap', property: 'gap', current: '8px', options: ['12px', '16px', '24px', '32px'], kind: 'spacing' },
      { selector: '.tl-actions .tl-btn', label: 'button height', property: 'min-height', current: '44px', options: ['48px', '56px'], kind: 'size' },
      { selector: '.tl-actions', label: 'button arrangement', property: 'flex-direction', current: 'column', options: ['row'], kind: 'arrangement' },
    ],
    Component: DeleteDialog,
  },
  {
    id: 'toolbar',
    name: 'Icon toolbar',
    short: 'Toolbar · 32 px icons',
    description: 'Seven 32 × 32 px icon buttons with 4 px gaps; “Delete document” sits next to “Redo”. Below the 34 px measured range.',
    focus: { intendedId: 'redo', activatedId: 'trash' },
    surfaces: [
      { selector: '.tl-toolbar', label: 'icon gap', property: 'gap', current: '4px', options: ['8px', '12px', '16px'], kind: 'spacing' },
      { selector: '.tl-toolbar .tl-icon-btn', label: 'icon button size', property: 'min-width', alsoProperty: 'min-height', current: '32px', options: ['40px', '44px', '48px'], kind: 'size' },
    ],
    Component: Toolbar,
  },
  {
    id: 'list',
    name: 'List row with trailing Delete',
    short: 'List · trailing Delete',
    description: 'Three 48 px file rows; each has a 40 × 40 px Delete icon 4 px from the row’s Open target.',
    focus: { intendedId: 'open-1', activatedId: 'delete-1' },
    surfaces: [
      { selector: '.tl-row', label: 'row gap', property: 'gap', current: '4px', options: ['8px', '12px', '16px', '24px'], kind: 'spacing' },
      { selector: '.tl-list', label: 'row spacing', property: 'gap', current: '2px', options: ['8px', '12px'], kind: 'spacing' },
      { selector: '.tl-row .tl-row-delete', label: 'Delete size', property: 'min-width', alsoProperty: 'min-height', current: '40px', options: ['44px', '48px'], kind: 'size' },
    ],
    Component: ListRows,
  },
  {
    id: 'settings',
    name: 'Phone settings panel',
    short: 'Settings · switches',
    description: 'Settings list with 44 px rows, 48 × 28 px switches and destructive Clear Data / Reset rows 6 px apart.',
    focus: { intendedId: 'autosync', activatedId: 'clear' },
    surfaces: [
      { selector: '.tl-settings-list', label: 'row gap', property: 'gap', current: '6px', options: ['10px', '14px', '20px'], kind: 'spacing' },
      { selector: '.tl-settings-list .tl-setting-row', label: 'row height', property: 'min-height', current: '44px', options: ['52px', '56px'], kind: 'size' },
    ],
    Component: SettingsPanel,
  },
]

export function specimenById(id: string): SpecimenDef {
  return SPECIMENS.find(s => s.id === id) ?? SPECIMENS[0]!
}
