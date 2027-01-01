/**
 * What players read under 종 → 업데이트 노트, newest first. Shipped with the game, so it always matches the version being
 * played: add an entry in the same change that goes live. In plain words; docs/UPDATE-NOTES.md is the developers' record.
 */
export interface UpdateNote {
  /** YYYY-MM-DD */
  date: string;
  title: string;
  /** Markdown. */
  body: string;
}

export const UPDATE_NOTES: readonly UpdateNote[] = [
  {
    date: '2027-01-01',
    title: '확인할 공지를 종이 알려 줘요',
    body: `
- 아직 보지 않은 공지가 있으면 오른쪽 위 종에 **느낌표**가 뜨고 반짝여요.
- 내용이 바뀐 공지도 다시 알려 줘요.
`,
  },
  {
    date: '2026-12-30',
    title: '농장과 목장, 숲에 새 친구들이 찾아왔어요',
    body: `
- 농장에서 **햄스터**, 벌목장에서 **너구리**를 만나 보세요. 털빛은 각각 세 가지예요.
- 목장에서는 보더콜리를 더 자주 볼 수 있고, 가끔 **웰시코기**도 찾아와요.
- 숲속 여우는 이제 드물게 모습을 드러내요. 이미 길들인 여우는 그대로예요.
`,
  },
  {
    date: '2026-12-30',
    title: '레스토랑에 생선구이가 생겼어요',
    body: `
- 광장 레스토랑에서 **생선구이**를 만들 수 있어요. 생선, 목재, 소금이 하나씩 필요해요.
- 생선과 목재는 재료란에서 직접 골라요. 처음에는 가방에서 가장 흔한 재료가 골라져 있어요.
- 비늘을 벗기고 소금을 뿌린 뒤 석쇠에 구워요. 금빛 칸에서 한 번 뒤집어 주세요.
`,
  },
  {
    date: '2026-12-30',
    title: '공지와 업데이트 노트가 읽기 편해졌어요',
    body: `
- 공지사항과 업데이트 노트에 **굵은 글씨**, 제목, 목록, 표가 보여요.
`,
  },
  {
    date: '2026-12-30',
    title: '펫에게 성향이 생겼어요',
    body: `
- 펫마다 애교쟁이, 먹보, 겁쟁이, 천재 중 하나의 성향을 가져요. 펫 창에서 볼 수 있어요.
- 2시간마다 펫을 쓰다듬을 수 있어요. 머리에 하트 말풍선이 뜨면 눌러 주세요.
`,
  },
  {
    date: '2026-12-27',
    title: '목장이 새로워졌어요',
    body: `
- 치즈와 버터를 직접 만드는 유제품 작업대가 생겼어요.
- 새 가축 닭이 들어왔어요. 채소를 먹고 달걀을 낳아요.
- 동물이 아기에서 어른으로 자라요.
- 화면을 문질러 동물을 쓰다듬을 수 있어요.
- 먹이통이 두 배로 커지고, 서쪽에도 문이 생겼어요.
`,
  },
];
