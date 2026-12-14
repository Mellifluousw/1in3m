import { useState } from 'react'
import { useI18n } from '../../app/i18n'
import type { Life } from '../../engine/types'
import { lastWords, NOTE_MAX, notesFor, QUESTIONS, saveLastWords } from './notes'

/** At the memorial: the notes left at each pause, and a few last words to the person. */
export function LastWords({ life }: { life: Life }) {
  const { pick } = useI18n()
  const who = { seed: life.character.seed, setup: life.character.setup }
  const notes = notesFor(who)
  const [text, setText] = useState(() => lastWords(who))
  const name = life.character.identity.givenName
  return (
    <section className="mx-auto mt-12 max-w-2xl" aria-labelledby="words-h" data-last-words>
      {notes.length > 0 && (
        <>
          <h2 className="kicker mb-4">{pick({ mn: 'Замдаа үлдээсэн тэмдэглэлүүд', en: 'Notes you left along the way' })}</h2>
          <ul className="space-y-4">
            {notes.map((n) => (
              <li key={n.age} className="border-l-2 border-ember pl-4">
                <p className="text-label text-mist">{pick({ mn: `${n.age} нас`, en: `Age ${n.age}` })}{QUESTIONS[n.age] ? ` · ${pick(QUESTIONS[n.age])}` : ''}</p>
                <p className="hand mt-1 text-[1.45rem] leading-snug text-paper">{n.text}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2 id="words-h" className="kicker mt-10 mb-3">{pick({ mn: 'Түүнд хэлэх сүүлчийн үг', en: `A few last words to ${name}` })}</h2>
      <textarea
        aria-labelledby="words-h" value={text} maxLength={NOTE_MAX} rows={3}
        onChange={(e) => { setText(e.target.value); saveLastWords(who, e.target.value) }}
        placeholder={pick({ mn: 'Баярлалаа. Сайхан амьдарсан шүү...', en: 'Thank you. You lived well...' })}
        className="hand w-full resize-y rounded-2xl border border-line bg-coal p-4 text-[1.4rem] leading-snug text-paper placeholder:text-mist focus:border-ember focus:outline-none"
      />
      <p className="mt-2 text-label text-mist">{pick({ mn: 'Зөвхөн энэ төхөөрөмж дээр хадгалагдана.', en: 'Kept on this device only.' })}</p>
    </section>
  )
}
