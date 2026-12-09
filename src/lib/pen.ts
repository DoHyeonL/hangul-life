// 펜슬(Apple Pencil, S펜, 서피스 펜)을 이 기기에서 쓴 적이 있는지 기억해요. 화면을 옮겨 다녀도 유지돼요.
// 펜슬로 쓰기 시작하면 그 뒤로 화면에 닿는 손바닥·손가락 터치는 두 게임 모두 무시해요(손바닥 무시).
let penUsed = false;

export const pen = {
  /** 펜슬이 화면에 닿을 때마다 불러요 */
  saw(e: { pointerType: string }) {
    if (e.pointerType === "pen") penUsed = true;
  },
  /** 펜슬을 쓰는 기기에서 들어온 손 터치면 true (무시할 입력) */
  isPalm(e: { pointerType: string }) {
    return e.pointerType === "touch" && penUsed;
  },
};
