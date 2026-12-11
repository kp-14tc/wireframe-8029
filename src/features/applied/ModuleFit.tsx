import { useState } from 'react'
import { evaluateModule, moduleMotors, moduleSources, type ModuleChoice } from '../../hardware/moduleFit'
const initial: ModuleChoice = {
  role: 'drive',
  motor: 'Kraken X60',
  adaptation: 'standard',
  controller: 'integrated',
  accessory: 'none',
}
export default function ModuleFit() {
  const [choice, setChoice] = useState(initial)
  const result = evaluateModule(choice)
  function edit<K extends keyof ModuleChoice>(key: K, value: ModuleChoice[K]) {
    setChoice({ ...choice, [key]: value })
  }
  return (
    <details className="panel applied-panel module-fit">
      <summary>MK5i motor and controller selection</summary>
      <p>
        Check a candidate for one module position before documenting its electrical architecture. The
        assessment robot pairs Kraken X60 drive with NEO V1.1 steering and a CANcoder.
      </p>
      <div className="migration-fields">
        <label className="field-label">
          Module position
          <select
            value={choice.role}
            onChange={(e) => edit('role', e.target.value as ModuleChoice['role'])}
          >
            <option value="drive">Drive</option>
            <option value="steer">Steering</option>
          </select>
        </label>
        <label className="field-label">
          Candidate motor
          <select
            value={choice.motor}
            onChange={(e) => edit('motor', e.target.value as ModuleChoice['motor'])}
          >
            {moduleMotors.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label className="field-label">
          Shaft specification
          <select
            value={choice.adaptation}
            onChange={(e) => edit('adaptation', e.target.value as ModuleChoice['adaptation'])}
          >
            <option value="standard">Standard motor configuration</option>
            <option value="keyed">8 mm keyed Vortex shaft</option>
            <option value="shaft-screw">NEO pinion secured by shaft screw</option>
          </select>
        </label>
        <label className="field-label">
          Motor controller
          <select
            value={choice.controller}
            onChange={(e) => edit('controller', e.target.value as ModuleChoice['controller'])}
          >
            <option value="integrated">Integrated Talon FX</option>
            <option value="max">SPARK MAX</option>
            <option value="flex">SPARK Flex</option>
          </select>
        </label>
        <label className="field-label">
          Adapter
          <select
            value={choice.accessory}
            onChange={(e) => edit('accessory', e.target.value as ModuleChoice['accessory'])}
          >
            <option value="none">Direct connection</option>
            <option value="solo">Vortex Solo Adapter</option>
            <option value="dock">SPARK Flex Dock</option>
          </select>
        </label>
      </div>
      <div aria-live="polite">
        <p>
          <b>Mechanical fit</b> ·{' '}
          {result.mechanical
            ? 'This selection matches a motor and shaft configuration listed by SDS.'
            : result.listed
              ? 'Check the shaft option required by SDS for this motor and role.'
              : 'This motor is outside the inspected SDS list for this role. Compatibility requires additional evidence.'}
        </p>
        <p>
          <b>Controller pairing</b> ·{' '}
          {result.control
            ? 'The selected controller and adapter match the modeled motor family.'
            : 'This controller and adapter combination has no verified pairing in this exercise.'}
        </p>
      </div>
      <p className="model-note">
        Mechanical fit, vendor software support and competition legality require independent checks.
        Kraken X80 performance and compatibility remain unverified in this release.
      </p>
      <div className="button-row">
        <a className="source-link" href={moduleSources.sds}>
          SDS MK5i product specifications ↗
        </a>
        <a className="source-link" href={moduleSources.rev}>
          REV controller compatibility ↗
        </a>
      </div>
    </details>
  )
}
