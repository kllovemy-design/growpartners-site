/* 연락처 버튼: 카카오톡 채널 주소가 설정되어 있으면 채널 링크를 활성화합니다. */
const kakao = document.getElementById('kakaoLink');
try {
  const raw = window.GROW_PARTNERS_KAKAO_URL;
  if (raw && kakao) {
    const url = new URL(raw);
    if (url.origin === 'https://pf.kakao.com' && url.pathname.length > 1) {
      kakao.href = url.href;
      kakao.hidden = false;
    }
  }
} catch {}
