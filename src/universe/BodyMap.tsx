import { bodyGroups, bodyGroupNames, subjects } from '../../shared/subjects';
const pins = [
  [78, 78],
  [98, 28],
  [85, 58],
  [101, 68],
  [101, 81],
  [60, 65],
  [100, 100],
  [69, 113],
  [49, 143],
  [35, 176],
  [25, 191],
  [101, 161],
  [101, 137],
  [81, 231],
  [82, 264],
  [75, 315],
  [66, 332],
];
const crops = [
  [47, 8, 107, 92],
  [29, 79, 143, 108],
  [13, 99, 168, 112],
  [40, 199, 116, 148],
];
function Camille({ back }: { back: boolean }) {
  const skin = '#bd8564';
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="100" cy="340" rx="57" ry="5" fill="#859d8b44" />
      <g fill={skin}>
        <path d="M69 111Q55 111 48 139L30 172L41 181Q66 157 78 126ZM131 111Q146 112 152 138L171 173L160 182Q134 157 123 125Z" />
        <path d="M33 169Q21 166 20 178L15 187Q13 193 18 192L25 182L19 194Q18 199 22 197L31 186L26 197Q29 202 33 195L40 184Q46 183 43 173Z" />
        <path
          transform="translate(200 0) scale(-1 1)"
          d="M33 169Q21 166 20 178L15 187Q13 193 18 192L25 182L19 194Q18 199 22 197L31 186L26 197Q29 202 33 195L40 184Q46 183 43 173Z"
        />
      </g>
      <path
        d="M65 175Q100 182 135 175L133 224L125 305L106 306L99 222L92 306L69 305L62 223Z"
        fill="#446d83"
      />
      <path
        d="M99 215L99 199M73 289L90 289M109 289L127 289"
        fill="none"
        stroke="#7da2ab"
        strokeWidth="3"
      />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(200 0) scale(-1 1)' : undefined}>
          <path d="M68 299L91 299L90 318Q83 333 61 331Q56 327 67 317Z" fill={skin} />
          <path d="M61 319Q72 318 90 313L94 326Q93 337 61 337Q54 334 57 328Z" fill="#c77f48" />
          <ellipse cx="67" cy="330" rx="9" ry="4.5" fill="#dda17d" />
          <path d="M61 325Q73 326 86 318" fill="none" stroke="#edbd82" strokeWidth="5" />
          <path d="M63 332L64 329M68 333L69 330" stroke="#9f6c51" strokeWidth="1" />
        </g>
      ))}
      <path
        d="M85 96L62 107L48 132L65 142L67 179Q98 189 135 177L135 141L151 132L139 109L113 97Z"
        fill="#477f6c"
      />
      <path
        d="M65 140L52 133M137 140L148 134M69 174Q101 182 132 173"
        fill="none"
        stroke="#91b48a"
        strokeWidth="4"
      />
      {!back && <path d="M77 139Q99 145 119 138L117 158Q98 174 79 158Z" fill="#699b81" />}
      <path d="M88 82L113 83L114 102Q101 116 86 102Z" fill={skin} />
      <path d="M85 101Q101 116 115 101" fill="none" stroke="#f2cc8d" strokeWidth="4" />
      <ellipse cx="100" cy="57" rx="39" ry="38" fill={skin} />
      <g fill={skin}>
        <ellipse cx="62" cy="64" rx="7.5" ry="10" />
        <ellipse cx="138" cy="64" rx="7.5" ry="10" />
      </g>
      {back ? (
        <path
          d="M62 63Q49 35 65 23Q66 12 84 14Q98 2 113 14Q134 10 139 29Q153 43 137 74Q127 96 99 96Q74 96 62 63Z"
          fill="#4a3734"
        />
      ) : (
        <>
          <path
            d="M62 62Q50 41 58 28Q61 16 75 17Q83 4 99 12Q116 3 126 17Q144 19 142 37Q145 51 136 62L126 45Q114 47 104 32Q91 50 64 44Z"
            fill="#4a3734"
          />
          <path
            d="M75 26Q79 16 90 19M103 21Q114 12 123 24"
            fill="none"
            stroke="#65483f"
            strokeWidth="3"
          />
          {[84, 116].map((x) => (
            <g key={x}>
              <path d={`M${x - 5} 51q5 -3 10 0`} fill="none" stroke="#614339" strokeWidth="2.5" />
              <ellipse cx={x} cy="58" rx="3.8" ry="5" fill="#38313a" />
              <circle cx={x - 1} cy="56" r="1.3" fill="white" />
            </g>
          ))}
          <path d="M100 61Q94 72 103 69" fill="none" stroke="#996047" strokeWidth="2.5" />
          <path d="M89 78Q100 85 112 77Q104 93 92 82Z" fill="#935347" />
          <path d="M92 79Q101 82 109 78" stroke="#ffeddb" fill="none" strokeWidth="2" />
        </>
      )}
    </g>
  );
}
function Mark({ part }: { part: number }) {
  const [x, y] = pins[part];
  const [rx, ry] = [
    [39, 46],
    [24, 12],
    [8, 6],
    [7, 7],
    [12, 5],
    [7, 11],
    [12, 7],
    [11, 9],
    [8, 15],
    [9, 9],
    [7, 6],
    [20, 12],
    [26, 17],
    [9, 19],
    [10, 9],
    [14, 10],
    [9, 5],
  ][part];
  const points =
    part === 0
      ? [[100, 55]]
      : [2, 5, 7, 8, 9, 10, 13, 14, 15, 16].includes(part)
        ? [
            [x, y],
            [200 - x, y],
          ]
        : [[x, y]];
  return (
    <g fill="#ffce6733" stroke="#fff8d5" strokeWidth="1.3">
      {points.map(([cx, cy]) => (
        <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} />
      ))}
    </g>
  );
}
export function BodyCover({ pick, disabled }: { pick?: (i: number) => void; disabled?: boolean }) {
  return (
    <svg
      className="cover-art body-cover"
      viewBox={pick ? '-74 0 348 349' : '-6 0 212 349'}
      role={pick ? 'group' : 'img'}
      aria-label="Camille, en pull vert, pantalon bleu et sandales"
    >
      <Camille back={false} />
      {pick &&
        [0, 11, 9, 13].map((i, k) => {
          const [x, y] = pins[i],
            right = k % 2 === 1,
            cx = right ? 170 : -70,
            cy = [46, 134, 176, 239][k],
            text = subjects.corps.entries[i].word;
          return (
            <g key={i}>
              <path
                d={`M${right ? cx : cx + 93} ${cy + 16}L${x} ${y}`}
                fill="none"
                stroke="#69745e"
                strokeWidth="1.3"
              />
              <circle cx={x} cy={y} r="2.8" fill="#fff0bc" />
              <foreignObject x={x - 17} y={y - 18} width="34" height="36">
                <button
                  data-remote
                  className="body-pin overview-pin"
                  aria-label={`Montrer ${text}`}
                  disabled={disabled}
                  onClick={() => pick(i)}
                />
              </foreignObject>
              <foreignObject x={cx} y={cy} width="94" height="33">
                <button
                  className="body-callout"
                  data-remote
                  disabled={disabled}
                  onClick={() => pick(i)}
                >
                  {text}
                </button>
              </foreignObject>
            </g>
          );
        })}
    </svg>
  );
}
export function BodyMap({
  index,
  pick,
  quiz = false,
  marked = true,
  disabled = false,
  options,
}: {
  index: number;
  pick?: (i: number) => void;
  quiz?: boolean;
  marked?: boolean;
  disabled?: boolean;
  options?: number[];
}) {
  const group = bodyGroups.findIndex((a) => a.includes(index)),
    ids = options ?? bodyGroups[group],
    box = crops[group],
    back = index === 12;
  const frame = quiz ? [box[0] - 18, box[1], box[2] + 36, box[3]] : box;
  // Keep numbered labels on their feature’s side and in anatomical order.
  // Shuffling the offered answers should not draw a line across another feature.
  const side = (i: number) => (pins[i][0] < 97 ? 0 : 1);
  const lanes = quiz
    ? [0, 1].map((s) => ids.filter((i) => side(i) === s).sort((a, b) => pins[a][1] - pins[b][1]))
    : [];
  return (
    <div className="body-map">
      <div className="body-window">
        <svg
          viewBox={frame.join(' ')}
          role="group"
          aria-label={`Camille ${back ? 'de dos' : 'de face'} : ${bodyGroupNames[group]}`}
        >
          <Camille back={back} />
          {ids
            .filter((i) => !(back && i === 11) && !(!back && i === 12))
            .map((i) => {
              const [x, y] = pins[i],
                hot = marked && i === index;
              const size = group === 0 ? (i === 0 ? 12 : 10) : 15;
              return (
                <g key={i}>
                  {hot && <Mark part={i} />}
                  {quiz &&
                    pick &&
                    (() => {
                      const n = ids.indexOf(i),
                        lane = lanes[side(i)],
                        cx = side(i) ? box[0] + box[2] + 8 : box[0] - 8,
                        cy = box[1] + box[3] * ((lane.indexOf(i) + 1) / (lane.length + 1)),
                        diameter = group === 0 ? 12 : 15;
                      return (
                        <>
                          <path
                            d={`M${cx} ${cy} L${x} ${y}`}
                            fill="none"
                            stroke="#566657"
                            strokeWidth=".8"
                          />
                          <circle cx={x} cy={y} r="1.1" fill="#fcf3be" />
                          <foreignObject
                            x={cx - diameter / 2}
                            y={cy - diameter / 2}
                            width={diameter}
                            height={diameter}
                          >
                            <button
                              data-remote
                              data-body-number={i}
                              className="body-number"
                              aria-label={`Point ${n + 1}`}
                              disabled={disabled}
                              onClick={() => pick(i)}
                            >
                              {n + 1}
                            </button>
                          </foreignObject>
                        </>
                      );
                    })()}
                  {pick && (
                    <foreignObject x={x - size / 2} y={y - size / 2} width={size} height={size}>
                      <button
                        data-remote
                        className="body-pin"
                        data-body-pin={i}
                        aria-label={`Montrer ${subjects.corps.entries[i].word}`}
                        disabled={disabled}
                        onClick={() => pick(i)}
                      />
                    </foreignObject>
                  )}
                </g>
              );
            })}
        </svg>
      </div>
      {pick && !quiz && (
        <div className="body-key">
          {ids.map((i) => (
            <button
              data-remote
              key={i}
              disabled={disabled}
              aria-pressed={marked && i === index}
              onClick={() => pick(i)}
            >
              {subjects.corps.entries[i].word}
            </button>
          ))}
        </div>
      )}
      {pick && !quiz && (
        <div className="body-spreads" aria-label="Planches de Camille">
          {bodyGroups.map((g, k) => (
            <button
              data-remote
              key={k}
              disabled={disabled}
              aria-pressed={group === k}
              onClick={() => pick(g[0])}
            >
              {bodyGroupNames[k]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
