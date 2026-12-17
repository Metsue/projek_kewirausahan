type CoverArtworkProps = {
  title: string;
  topic: string;
};

export default function CoverArtwork({ title, topic }: CoverArtworkProps) {
  const subject = `${title} ${topic}`.toLowerCase();
  const art = subject.includes("pencernaan") ? "digestion"
    : subject.includes("ekosistem") ? "ecosystem"
    : subject.includes("aljabar") || subject.includes("matematika kelas") ? "algebra"
    : subject.includes("iklim") ? "climate"
    : subject.includes("jaringan tumbuhan") ? "tissue"
    : subject.includes("fotosintesis") ? "photosynthesis"
    : subject.includes("pecahan") ? "fractions"
    : subject.includes("siklus air") ? "water"
    : subject.includes("eksplanasi") ? "literacy"
    : subject.includes("energi terbarukan") ? "energy"
    : subject.includes("persamaan linear") ? "equation"
    : subject.includes("keamanan digital") ? "security"
    : subject.includes("pancasila") ? "pancasila"
    : subject.includes("desain produk") ? "design"
    : subject.includes("sampah") ? "waste"
    : subject.includes("keragaman indonesia") || subject.includes("peta") ? "geography"
    : "learning";

  return (
    <svg className="cover-artwork" viewBox="0 0 260 210" role="img" aria-label={`Ilustrasi ${topic || title}`}>
      <circle cx="217" cy="37" r="30" fill="#fff" opacity=".37" />
      <circle cx="35" cy="47" r="9" fill="#fff" opacity=".5" />
      <path d="M0 183c34-20 69-20 99-8s71 11 103-10 48-12 58-5v50H0Z" fill="#fff" opacity=".42" />
      {art === "digestion" && <g stroke="#174f46" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M85 38c0-13 9-20 20-20s20 8 20 20v33c0 10 8 17 17 17h11c11 0 21 10 21 23 0 12-8 22-17 27-7 4-9 10-9 19v12c0 15-13 26-28 25-15-1-26-12-26-27v-7c0-10-3-17-12-25-9-7-14-18-14-29 0-15 10-27 25-31V38Z" fill="#e98260" />
        <path d="M84 151c17-8 45-8 64 0M93 163c16 7 38 7 54 0M101 177c12-6 26-6 39 0" fill="none" stroke="#fff5dd" strokeWidth="5" />
        <path d="M104 19v50" fill="none" stroke="#fff5dd" strokeWidth="9" />
      </g>}
      {art === "ecosystem" && <g>
        <circle cx="202" cy="40" r="23" fill="#ffce62" />
        <path d="M10 144 75 66l57 78ZM91 151l70-103 83 103Z" fill="#8aaf9f" />
        <path d="m75 66 22 31-18-7-15 8ZM161 48l21 31-22-7-16 9Z" fill="#fffdf3" />
        <path d="M0 152c47-32 90-22 127 2 38-32 84-34 133-9v65H0Z" fill="#6f9c72" />
        <path d="M1 177c60-17 98-13 155 5 41 13 68 6 104-5" fill="none" stroke="#d1e6c6" strokeWidth="10" />
        <path d="M41 155v-49m0 22-16-14m16 7 15-21M212 155V95m0 28-17-16m17 2 16-18" stroke="#5f704b" strokeWidth="7" strokeLinecap="round" />
        <circle cx="41" cy="101" r="23" fill="#3f8e68" /><circle cx="212" cy="91" r="27" fill="#3f8e68" />
      </g>}
      {art === "algebra" && <g>
        <rect x="30" y="22" width="200" height="158" rx="12" fill="#225d55" stroke="#fff7df" strokeWidth="7" />
        <path d="M61 65h52M61 75h35m-35 55h138" stroke="#8ccab4" strokeWidth="3" strokeLinecap="round" />
        <text x="60" y="116" fill="#fff6df" fontSize="39" fontFamily="Georgia, serif">3x + 5</text>
        <circle cx="200" cy="145" r="15" fill="#ffcb61" /><text x="191" y="153" fill="#174f46" fontSize="22" fontWeight="700">?</text>
      </g>}
      {art === "climate" && <g>
        <circle cx="125" cy="107" r="73" fill="#72b9c9" stroke="#f4faf4" strokeWidth="8" />
        <path d="M63 82c12-12 27-20 42-20l20 13-8 18-22 6-7 22-20-7m69-57 25 7 14 20-17 12-6 23-26 11-18-21 10-23 18-5" fill="#4d9a69" />
        <path d="M67 142c31 34 76 42 113 12" fill="none" stroke="#d6ebd2" strokeWidth="8" />
        <path d="M195 85v62a15 15 0 1 1-21 0V85a10 10 0 0 1 21 0Z" fill="#fff9ed" stroke="#dd6e54" strokeWidth="4" />
        <path d="M184 93v66" stroke="#dd6e54" strokeWidth="7" strokeLinecap="round" />
      </g>}
      {art === "tissue" && <g>
        <path d="M126 176V87m0 45c-32 0-57-14-68-48 38-4 59 12 68 48Zm0-24c10-40 34-58 74-55-9 39-36 58-74 55Z" fill="#72a966" stroke="#315f45" strokeWidth="5" strokeLinejoin="round" />
        <path d="M58 85c28 6 45 18 68 47m74-79c-28 18-48 34-74 55" fill="none" stroke="#d1edb0" strokeWidth="3" />
        <rect x="78" y="170" width="96" height="18" rx="9" fill="#9b6c53" />
        <circle cx="38" cy="47" r="19" fill="#e6a46c" opacity=".6" /><circle cx="224" cy="151" r="21" fill="#e6a46c" opacity=".6" />
      </g>}
      {art === "photosynthesis" && <g>
        <circle cx="195" cy="48" r="31" fill="#ffca62" />
        <path d="m195 4v-12m0 113V93M152 48h-14m114 0h-13m-76-32-10-10m88 84-10-10m-69 0-10 10m88-84-10 10" stroke="#e3a945" strokeWidth="5" strokeLinecap="round" />
        <path d="M125 178v-75m0 33c-29 2-52-12-58-42 29-2 49 12 58 42Zm0-20c7-33 27-49 57-45-8 32-29 49-57 45Z" fill="#4b9e69" stroke="#2b674d" strokeWidth="4" />
        <path d="M55 172h142" stroke="#735840" strokeWidth="8" strokeLinecap="round" />
        <path d="m38 73 20-16m-20 16 4-25m-4 25 24 5m146 54-14 18m14-18-3 26m3-26-25-4" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </g>}
      {art === "fractions" && <g>
        <circle cx="128" cy="111" r="75" fill="#fffaf0" stroke="#b77d4a" strokeWidth="7" />
        <path d="M128 111V36a75 75 0 0 1 75 75Z" fill="#ebaa67" />
        <path d="M128 111h75a75 75 0 0 1-75 75Z" fill="#f5cd84" />
        <path d="M128 111v75a75 75 0 0 1-75-75Z" fill="#79ac91" />
        <path d="M128 111H53a75 75 0 0 1 75-75Z" fill="#d8896b" />
        <path d="M128 36v150M53 111h150" stroke="#fff9eb" strokeWidth="5" />
        <circle cx="128" cy="111" r="9" fill="#fff9eb" />
        <text x="208" y="66" fontSize="23" fontFamily="Georgia, serif" fill="#174f46">¼</text>
      </g>}
      {art === "water" && <g>
        <circle cx="194" cy="43" r="23" fill="#ffcb69" />
        <path d="M46 93c-14 0-25-11-25-25s12-25 27-24c6-21 26-34 48-30 19 3 32 17 35 34 16-1 30 11 30 26 0 10-8 19-19 19Z" fill="#fff" stroke="#92b7c4" strokeWidth="4" />
        <path d="m68 109-9 24m39-24-9 24m39-24-9 24" stroke="#499cc1" strokeWidth="6" strokeLinecap="round" />
        <path d="M0 165c36-19 64-21 90-5 29 17 46 15 75-1 28-15 54-14 95 5v46H0Z" fill="#5caeca" />
        <path d="M10 183c32-11 49-11 72 0m50 2c27-10 45-9 71 1" stroke="#d2eff2" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M202 118c9-15 13-28 13-28s13 16 13 30a13 13 0 0 1-26-2Z" fill="#438caf" />
      </g>}
      {art === "literacy" && <g>
        <path d="M129 171c-25-18-59-23-101-15V51c41-9 75-2 101 16 26-18 60-25 101-16v105c-42-8-76-3-101 15Z" fill="#fffdf4" stroke="#307066" strokeWidth="6" strokeLinejoin="round" />
        <path d="M129 67v104M48 84c22-2 42 0 61 9M48 106c23-2 44 0 61 9M48 128c21-2 41 1 60 9m41-44c19-9 39-11 61-9m-61 31c18-9 38-11 61-9m-61 31c19-8 38-11 61-9" fill="none" stroke="#9ac5b5" strokeWidth="4" strokeLinecap="round" />
        <path d="M157 36c23-18 39-19 46-7-9 23-23 42-43 56" fill="#e8a165" stroke="#945f49" strokeWidth="3" />
        <path d="m158 83-4 10" stroke="#945f49" strokeWidth="3" />
      </g>}
      {art === "energy" && <g>
        <circle cx="205" cy="35" r="27" fill="#ffcc69" />
        <path d="M33 155h120l25 39H9Z" fill="#286f7d" stroke="#e6f3ed" strokeWidth="5" />
        <path d="M62 155 49 194m52-39v39m33-39 12 39M25 175h142" fill="none" stroke="#a8d3d5" strokeWidth="3" />
        <path d="M191 178V73m0 0-42-24m42 24 38-35m-38 35 3 50" fill="none" stroke="#f9f8ef" strokeWidth="10" strokeLinecap="round" />
        <circle cx="191" cy="73" r="8" fill="#eeb960" />
        <path d="M42 146V82m0 19-17-16m17 4 14-19" stroke="#236953" strokeWidth="7" strokeLinecap="round" />
        <circle cx="42" cy="73" r="20" fill="#64a079" />
      </g>}
      {art === "equation" && <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M130 42v133m-56 0h112M57 72h146" stroke="#245c57" strokeWidth="9" />
        <path d="m78 72-31 72h62Zm104 0-31 72h62Z" fill="#f3c870" stroke="#245c57" strokeWidth="4" />
        <path d="M44 145c6 24 61 24 68 0m36 0c7 24 62 24 68 0" fill="#e9a964" stroke="#245c57" strokeWidth="4" />
        <rect x="60" y="112" width="36" height="23" rx="5" fill="#fff7df" /><text x="68" y="130" fill="#245c57" fontSize="16" fontWeight="700" stroke="none">2x</text>
        <rect x="166" y="112" width="36" height="23" rx="5" fill="#fff7df" /><text x="174" y="130" fill="#245c57" fontSize="16" fontWeight="700" stroke="none">12</text>
      </g>}
      {art === "security" && <g>
        <path d="M130 25c29 23 55 25 77 29v45c0 47-28 78-77 99-49-21-77-52-77-99V54c22-4 48-6 77-29Z" fill="#fffaf0" stroke="#2d7061" strokeWidth="8" />
        <path d="M92 103h76v63H92Z" rx="8" fill="#e9b76a" stroke="#2d7061" strokeWidth="5" />
        <path d="M108 103V87a22 22 0 0 1 44 0v16" fill="none" stroke="#2d7061" strokeWidth="7" />
        <circle cx="130" cy="129" r="7" fill="#2d7061" /><path d="M130 134v17" stroke="#2d7061" strokeWidth="6" strokeLinecap="round" />
      </g>}
      {art === "pancasila" && <g>
        <path d="M25 119 130 38l105 81v68H25Z" fill="#f7f2da" stroke="#376f61" strokeWidth="6" strokeLinejoin="round" />
        <path d="M84 187v-55h92v55" fill="#89baa1" stroke="#376f61" strokeWidth="5" />
        <circle cx="130" cy="96" r="19" fill="#e7b45d" /><path d="m130 82 4 11 12 1-9 7 3 11-10-6-10 6 3-11-9-7 12-1Z" fill="#fff9e8" />
        <circle cx="47" cy="179" r="13" fill="#d4916a" /><path d="M29 206c1-18 7-25 18-25s18 7 18 25" fill="#317c7b" />
        <circle cx="212" cy="179" r="13" fill="#d4916a" /><path d="M194 206c1-18 7-25 18-25s18 7 18 25" fill="#d1a453" />
      </g>}
      {art === "design" && <g>
        <rect x="35" y="28" width="190" height="159" rx="14" fill="#edf8f5" stroke="#2e6b68" strokeWidth="7" />
        <path d="M35 61h190" stroke="#2e6b68" strokeWidth="5" /><circle cx="54" cy="45" r="4" fill="#e58569" /><circle cx="69" cy="45" r="4" fill="#e6b964" /><circle cx="84" cy="45" r="4" fill="#77ac8f" />
        <rect x="55" y="80" width="70" height="79" rx="6" fill="#cce1d6" /><circle cx="90" cy="108" r="19" fill="#e4aa6d" /><path d="m61 147 22-20 16 12 18-14" stroke="#4e8f78" strokeWidth="5" fill="none" />
        <path d="M143 88h60m-60 17h43m-43 18h53" stroke="#539387" strokeWidth="7" strokeLinecap="round" /><rect x="143" y="140" width="57" height="18" rx="9" fill="#e7b665" />
      </g>}
      {art === "waste" && <g>
        <path d="M40 89h55l-6 93H46Zm81 0h55l-6 93h-43Zm81 0h35l-5 93h-36Z" fill="#6ca187" stroke="#2b6e5b" strokeWidth="5" strokeLinejoin="round" />
        <path d="M37 87h62m19 0h62m19 0h41" stroke="#2b6e5b" strokeWidth="9" strokeLinecap="round" />
        <path d="m56 125 11-13 7 12m-8-12 16 3m-6 35 14-2-7-12m7 12-12 9m-4-33-12 9 10 9" stroke="#fff9e8" strokeWidth="4" fill="none" strokeLinejoin="round" />
        <path d="M128 129h40m-33 18h26m41-18h30m-25 18h20" stroke="#f4df9b" strokeWidth="5" strokeLinecap="round" />
        <path d="M48 55c18-20 40-20 58 0m43-16c11-14 22-14 34 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>}
      {art === "geography" && <g>
        <path d="M12 168c37-20 67-20 99-5 35 17 67 8 106-9 17-7 30-4 43 4v52H0Z" fill="#7bb8c8" />
        <path d="M17 118c20-12 33-10 54 2l17-10 28 11-4 20-28 10-34-9-30 9Zm116-39 31-11 31 10 23-8 25 17-14 16-40 4-24 19-24-7Z" fill="#73aa77" stroke="#3c806b" strokeWidth="4" strokeLinejoin="round" />
        <path d="m50 96 30-40 24 39m63-42 29-36 28 43" fill="#c58d69" stroke="#fff9e8" strokeWidth="5" strokeLinejoin="round" />
        <path d="m80 56 10 14-10-4-9 4m125-53 10 15-10-4-10 5" fill="#fff9e8" />
        <circle cx="39" cy="37" r="17" fill="#f3c978" />
      </g>}
      {art === "learning" && <g>
        <path d="M130 171c-30-17-61-23-102-14V56c41-9 72-3 102 15 30-18 61-24 102-15v101c-41-9-72-3-102 14Z" fill="#fffaf0" stroke="#2d7061" strokeWidth="7" strokeLinejoin="round" />
        <path d="M130 71v100M52 92h51m-51 21h51m-51 21h38m67-42h51m-51 21h51m-51 21h38" stroke="#94bfaa" strokeWidth="5" strokeLinecap="round" />
        <circle cx="130" cy="41" r="16" fill="#e9bd6c" />
      </g>}
    </svg>
  );
}
