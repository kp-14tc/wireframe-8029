import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { benches } from '../../app/tools'
import Hardware from './Hardware'
import Migration from './Migration'
import Layout from './Layout'
import Capstone from './Capstone'
import '../../styles/applied.css'
export default function Applied({ tool }: { tool: string }) {
  const info = benches.find((b) => b.id === tool)!
  return (
    <section className="page applied">
      <Link className="eyebrow" to="/simulators">
        <ArrowLeft size={14} /> Simulators
      </Link>
      <h1>{info.title}</h1>
      <p className="subtitle">{info.description}</p>
      {tool === 'hardware' ? (
        <Hardware />
      ) : tool === 'layout' ? (
        <Layout />
      ) : tool === 'migration' ? (
        <Migration />
      ) : (
        <Capstone />
      )}
    </section>
  )
}
