import { Reveal } from './Reveal'

export function SectionHeader({ kicker, title, lead, id }: { kicker: string; title: string; lead?: string; id?: string }) {
  return (
    <Reveal className="max-w-3xl">
      <p className="kicker mb-5">{kicker}</p>
      <h2 id={id} className="text-title font-semibold">
        {title}
      </h2>
      {lead && <p className="text-lead mt-6 max-w-2xl text-paper/70">{lead}</p>}
    </Reveal>
  )
}
