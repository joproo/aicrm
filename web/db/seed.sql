-- 샘플 8건. leads가 비어 있을 때만 넣으므로 다시 실행해도 중복되거나 덮어쓰지 않는다.
insert into leads (company, contact, value, stage, priority, owner, next_action, next_date, source, notes)
select *
  from (values
    ('한빛소프트웨어',   '김민준 팀장',   12000000::bigint, 'lead',     'mid',  '이서연', '소개 메일 발송', current_date + 1, '웹사이트', ''),
    ('스마트물류',       '최유나 과장',   28000000,         'contact',  'high', '이서연', '니즈 파악 콜',   current_date,     '소개',     '물류 자동화 관심 높음'),
    ('오렌지헬스',       '정하늘 실장',    9000000,         'contact',  'mid',  '정우성', '자료 송부',      current_date - 2, '이벤트',   ''),
    ('블루오션 마케팅',  '윤서준 대표',   15000000,         'meeting',  'high', '김도윤', '데모 미팅',      current_date + 2, '콜드콜',   ''),
    ('대성제조',         '장태호 부장',   54000000,         'proposal', 'high', '김도윤', '견적서 후속 콜', current_date - 1, '소개',     '경쟁사 2곳 비교 중'),
    ('라온핀테크',       '서예린 매니저', 21000000,         'nego',     'high', '정우성', '계약 조건 조율', current_date + 1, '이벤트',   ''),
    ('하늘여행사',       '오승현 과장',    6200000,         'won',      'mid',  '이서연', '온보딩 킥오프',  current_date + 7, '웹사이트', ''),
    ('씨앤디상사',       '임재현 차장',    8000000,         'lost',     'low',  '정우성', '',               null::date,       '콜드콜',   '예산 동결')
  ) as sample
 where not exists (select 1 from leads);
