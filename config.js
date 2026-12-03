/*
  라인앤클린 — 견적 저장/관리자 기능 설정 (Supabase)

  1) supabase.com 에서 프로젝트를 만들고 SQL Editor에서 supabase-setup.sql 을 실행
  2) Project Settings → API 에서 아래 두 값을 복사해서 붙여넣기
     - Project URL            → SUPABASE_URL
     - anon / publishable key → SUPABASE_ANON_KEY  (공개돼도 되는 키입니다. secret/service_role 키는 절대 넣지 마세요!)
  3) Authentication → Users 에서 관리자 계정(이메일+비밀번호)을 만들고,
     Authentication 설정에서 "Allow new users to sign up"(신규 가입 허용)을 꺼 주세요.
*/
window.LC_CONFIG = {
  SUPABASE_URL: "https://fdyraaqfufbztvrrjepv.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_q9mvsKT7u5nzDLq6lryfPA_yzjgwkAl"
};
