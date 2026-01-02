import React from 'react';
import { Card, Button, Input } from './ui';
import { useAppStore } from '../store/useAppStore';
import { Shield, Bell, UserCog, EyeOff } from 'lucide-react';

export const Settings: React.FC = () => {
  const maskSensitive = useAppStore((state) => state.maskSensitive);
  const setMaskSensitive = useAppStore((state) => state.setMaskSensitive);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-textStrong">설정</h1>
        <p className="text-neutral-textMuted">권한, 보안, 알림 설정을 관리합니다.</p>
      </div>

      <Card title="역할 및 권한">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="border border-neutral-border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <UserCog className="h-4 w-4 text-brand-primary" />
              <p className="font-semibold text-neutral-textStrong">관리자</p>
            </div>
            <ul className="text-xs text-neutral-textMuted space-y-1 list-disc ml-4">
              <li>케이스 읽기/쓰기</li>
              <li>AI 정책 관리</li>
              <li>지표 및 감사 로그</li>
            </ul>
          </div>
          <div className="border border-neutral-border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <UserCog className="h-4 w-4 text-brand-primary" />
              <p className="font-semibold text-neutral-textStrong">실무자</p>
            </div>
            <ul className="text-xs text-neutral-textMuted space-y-1 list-disc ml-4">
              <li>케이스 처리</li>
              <li>AI 결과 검토</li>
              <li>OCR 검토</li>
            </ul>
          </div>
          <div className="border border-neutral-border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <UserCog className="h-4 w-4 text-brand-primary" />
              <p className="font-semibold text-neutral-textStrong">고객</p>
            </div>
            <ul className="text-xs text-neutral-textMuted space-y-1 list-disc ml-4">
              <li>채팅 상담</li>
              <li>진행 상태 조회</li>
              <li>정보 제출</li>
            </ul>
          </div>
        </div>
      </Card>

      <Card title="보안 및 마스킹">
        <div className="space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-brand-primary/10 flex items-center justify-center">
              <Shield className="h-4 w-4 text-brand-primary" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-neutral-textStrong">민감 데이터 마스킹</p>
              <p className="text-xs text-neutral-textMuted">SSN, 여권번호 등 민감 정보를 자동 마스킹합니다.</p>
            </div>
            <input
              type="checkbox"
              checked={maskSensitive}
              onChange={(e) => setMaskSensitive(e.target.checked)}
            />
          </div>
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-brand-primary/10 flex items-center justify-center">
              <EyeOff className="h-4 w-4 text-brand-primary" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-neutral-textStrong">고객 화면 분리</p>
              <p className="text-xs text-neutral-textMuted">내부 화면과 고객 화면을 분리하여 접근을 제한합니다.</p>
            </div>
            <input type="checkbox" checked disabled />
          </div>
        </div>
      </Card>

      <Card title="알림 설정">
        <div className="space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-brand-primary/10 flex items-center justify-center">
              <Bell className="h-4 w-4 text-brand-primary" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-neutral-textStrong">AI 품질 경고 알림</p>
              <p className="text-xs text-neutral-textMuted">신뢰도 낮은 결과를 실시간으로 알림합니다.</p>
            </div>
            <input type="checkbox" defaultChecked />
          </div>
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-brand-primary/10 flex items-center justify-center">
              <Bell className="h-4 w-4 text-brand-primary" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-neutral-textStrong">케이스 마감 알림</p>
              <p className="text-xs text-neutral-textMuted">마감 임박 케이스를 하루 전에 알림합니다.</p>
            </div>
            <input type="checkbox" />
          </div>
        </div>
      </Card>

      <Card title="시스템 연동">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="알림 수신 이메일" placeholder="admin@immigration.ai" />
          <Input label="외부 CRM 연동 키" placeholder="연동 키를 입력하세요" />
        </div>
        <div className="flex justify-end mt-4">
          <Button variant="primary">설정 저장</Button>
        </div>
      </Card>
    </div>
  );
};
