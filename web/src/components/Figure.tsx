import { type ReactNode, useId } from "react";

interface Props { title: string; note: string; head: string[]; rows: (string | number)[][]; children: ReactNode }

/** A chart with its title, and all its numbers as a table for those who cannot use the picture. */
export function Figure({ title, note, head, rows, children }: Props) {
  const id = useId();
  return (
    <figure aria-labelledby={id}>
      <figcaption><h3 id={id}>{title}</h3><p>{note}</p></figcaption>
      {children}
      <details>
        <summary>Show the numbers</summary>
        <div className="scroll">
          <table>
            <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
