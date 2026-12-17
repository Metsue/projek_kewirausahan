import { useRef, useState } from "react";

export type LearningSection = {
  title: string;
  body: string;
  points?: string[];
  example?: { title: string; text: string };
  table?: { headers: string[]; rows: string[][] };
  questions?: { prompt: string; answer: string }[];
  activity?: string;
  takeaway?: string;
};

export function LessonPage({ section, subject, level, page, total, compact = false }: {
  section: LearningSection;
  subject: string;
  level: string;
  page: number;
  total: number;
  compact?: boolean;
}) {
  return (
    <article className={`lesson-page${compact ? " lesson-page-compact" : ""}`}>
      <header className="lesson-page-header"><span>EDUKIT BANUA</span><span>{subject} · {level}</span></header>
      <span className="lesson-chapter">BAGIAN {String(page).padStart(2, "0")}</span>
      <h3>{section.title}</h3>
      <div className="lesson-page-body">
        {section.body.split("\n\n").map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        {section.points?.length ? <ul>{(compact ? section.points.slice(0, 2) : section.points).map((point) => <li key={point}>{point}</li>)}</ul> : null}
        {section.table && <div className="lesson-table"><table><caption>{section.title}: ringkasan</caption><thead><tr>{section.table.headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead><tbody>{(compact ? section.table.rows.slice(0, 2) : section.table.rows).map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{cell}</td>)}</tr>)}</tbody></table></div>}
        {section.example && <aside className="lesson-example"><strong>{section.example.title}</strong><p>{section.example.text}</p></aside>}
        {section.activity && <aside className="lesson-activity"><strong>Ayo praktik</strong><p>{section.activity}</p></aside>}
        {!compact && section.questions?.length ? <div className="lesson-questions"><h4>Latihan & pembahasan</h4><p>Kerjakan terlebih dahulu, lalu buka pembahasan untuk memeriksa jawaban.</p><ol>{section.questions.map((question, index) => <li key={question.prompt}><p>{question.prompt}</p><details><summary>Lihat pembahasan soal {index + 1}</summary><p>{question.answer}</p></details></li>)}</ol></div> : null}
        {!compact && section.takeaway && <aside className="lesson-takeaway"><strong>Ingat kembali</strong><p>{section.takeaway}</p></aside>}
      </div>
      <footer className="lesson-page-footer"><span>Materi pembelajaran EduKit Banua</span><span>{page} / {total}</span></footer>
    </article>
  );
}

export default function MaterialReader({ title, subject, level, sections }: {
  title: string;
  subject: string;
  level: string;
  sections: LearningSection[];
}) {
  const [activePage, setActivePage] = useState(0);
  const readingPanel = useRef<HTMLDivElement>(null);
  const changePage = (index: number) => {
    setActivePage(index);
    requestAnimationFrame(() => {
      readingPanel.current?.focus({ preventScroll: true });
      readingPanel.current?.scrollIntoView({ block: "start" });
    });
  };
  if (!sections.length) return null;
  return (
    <section className="material-reader" id="material-reader" aria-label={`Baca isi ${title}`}>
      <div className="section-title"><div><span className="overline">BACA SEBELUM MEMILIH</span><h2>Jelajahi isi materi</h2><p>Pilih bagian untuk membaca materi, mencoba latihan, dan melihat pembahasannya.</p></div><span className="type-pill">{sections.length} bagian tersedia</span></div>
      <div className="reader-layout">
        <nav className="reader-contents" aria-label="Daftar isi materi"><span className="overline">DAFTAR ISI</span><h3>{title}</h3>{sections.map((section, index) => <button key={section.title} type="button" className={activePage === index ? "active" : ""} aria-current={activePage === index ? "step" : undefined} onClick={() => changePage(index)}><span>{String(index + 1).padStart(2, "0")}</span><span>{section.title}</span></button>)}<p>Contoh materi buatan EduKit Banua. Sesuaikan kegiatan dengan kebutuhan kelas.</p></nav>
        <div className="reader-paper-wrap" ref={readingPanel} tabIndex={-1} aria-label={`Bagian ${activePage + 1}: ${sections[activePage].title}`}>
          <LessonPage key={activePage} section={sections[activePage]} subject={subject} level={level} page={activePage + 1} total={sections.length} />
          <div className="reader-pagination"><button className="button secondary compact" disabled={activePage === 0} onClick={() => changePage(activePage - 1)}>← Sebelumnya</button><span aria-live="polite">{activePage + 1} dari {sections.length}</span><button className="button compact" disabled={activePage === sections.length - 1} onClick={() => changePage(activePage + 1)}>Berikutnya →</button></div>
        </div>
      </div>
    </section>
  );
}
