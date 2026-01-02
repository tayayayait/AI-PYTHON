export const TOAST_MESSAGES = {
  SAVE_SUCCESS: '저장 완료',
  SAVE_INVALID: '저장 실패: 입력값을 확인해주세요.',
  REVIEW_SAVE_SUCCESS: '검토 저장 완료',
  REVIEW_SAVE_BLOCKED: '저장 실패: 저신뢰 필드 확인 필요',
  DOCUMENT_REJECTED: '문서가 반려되었습니다.',
  CASE_ALREADY_COMPLETED: '이미 완료된 케이스입니다.',
} as const;

export const buildAdvanceToast = (statusLabel: string) => `다음 단계로 변경: ${statusLabel}`;

export const MODAL_MESSAGES = {
  UNSAVED_EXIT: {
    title: '저장되지 않은 변경사항',
    description: '저장하지 않고 나가면 변경사항이 사라집니다. 계속하시겠습니까?',
    confirmLabel: '나가기',
    cancelLabel: '취소',
  },
  UNSAVED_REJECT: {
    title: '저장되지 않은 변경사항',
    description: '저장하지 않고 반려하면 수정 내용이 사라집니다. 계속하시겠습니까?',
    confirmLabel: '반려하기',
    cancelLabel: '취소',
  },
} as const;
