import { useSearchParams } from 'react-router'
import { benches } from '../../app/tools'
import Hardware from './Hardware'
import Migration from './Migration'
import Layout from './Layout'
import Capstone from './Capstone'
import '../../styles/applied.css'
export default function Applied({ tool }: { tool: string }) {
  const [query] = useSearchParams()
  const capstoneLayout = query.get('project') === 'capstone'
  const info = benches.find((b) => b.id === tool)!
  return (
    <section className="page applied">
      <h1>{info.title}</h1>
      <p className="subtitle">{info.description}</p>
      {tool === 'hardware' ? (
        <Hardware />
      ) : tool === 'layout' ? (
        <Layout key={String(capstoneLayout)} capstone={capstoneLayout} />
      ) : tool === 'migration' ? (
        <Migration />
      ) : (
        <Capstone />
      )}
    </section>
  )
}
