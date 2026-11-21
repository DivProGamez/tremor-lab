/**
 * Calibration registry (Opus). The engine stays pure: callers (the app, the
 * kill test, tests) load a calibration file and register it; samplers and
 * evidence replay look it up by SHA-256 of its canonical JSON.
 */

import type { CalibrationData } from './m1-interface.js'
import { hashValue } from '../hash/sha256.js'

export interface CalibrationMeta {
  readonly levelMappingSource?: string
  readonly attribution?: string
  readonly devicePxPerCssPxSource?: string
}

export type LoadedCalibration = CalibrationData & CalibrationMeta

const registry = new Map<string, LoadedCalibration>()

export function calibrationHash(cal: LoadedCalibration): string {
  return hashValue(cal)
}

export function registerCalibration(cal: LoadedCalibration): string {
  const h = calibrationHash(cal)
  registry.set(h, cal)
  return h
}

export function getCalibration(hash: string): LoadedCalibration | null {
  return registry.get(hash) ?? null
}

export function registeredCalibrationHashes(): string[] {
  return [...registry.keys()]
}
