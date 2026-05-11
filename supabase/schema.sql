create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum (
    'Собственник',
    'Управляющая компания',
    'Генеральный менеджер',
    'Руководитель службы',
    'Исполнитель',
    'Наблюдатель'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.launch_status as enum (
    'Не начато',
    'В работе',
    'Ожидает решения',
    'Ожидает документы',
    'Ожидает подрядчика',
    'Ожидает собственника',
    'Просрочено',
    'Под риском',
    'Закрыто',
    'Снято'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.risk_level as enum ('Низкий', 'Средний', 'Высокий', 'Критический');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.entity_type as enum (
    'blocker',
    'risk',
    'decision',
    'budget-change',
    'staffing',
    'department',
    'document',
    'contract',
    'procurement',
    'contractor-note'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.memo_type as enum (
    'О критическом блокере открытия',
    'О риске переноса запуска',
    'О бюджетном изменении',
    'О необходимости решения собственника',
    'О зоне ответственности',
    'О договорном риске',
    'О неготовности службы',
    'О риске продаж / бронирований',
    'О риске безопасности гостей',
    'О риске репутационных потерь'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.memo_status as enum ('Черновик', 'Создана', 'К отправке', 'На согласовании', 'Направлена', 'Ответ получен', 'Отправлена', 'Принято в работу', 'Закрыта');
exception when duplicate_object then null;
end $$;

alter type public.memo_status add value if not exists 'Создана';
alter type public.memo_status add value if not exists 'На согласовании';
alter type public.memo_status add value if not exists 'Направлена';
alter type public.memo_status add value if not exists 'Ответ получен';

create table if not exists public.hotel_objects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text not null,
  target_opening_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.property_settings (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  name text not null,
  city text not null default '',
  property_type text not null default '',
  planned_opening_date date,
  owner_customer text not null default '',
  management_company text not null default '',
  launch_manager text not null default '',
  current_status text not null default '',
  comment text not null default '',
  real_mode boolean not null default false,
  demo_seed_disabled boolean not null default false,
  setup_completed boolean not null default false,
  preopening_start_date date,
  operating_period_end_date date,
  default_payroll_tax_rate numeric default 30.2,
  default_preopening_payment_owner text default 'Собственник',
  default_operational_payment_owner text default 'Объект',
  client_contact_name text,
  client_contact_email text,
  client_contact_phone text,
  launch_manager_name text,
  launch_manager_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id)
);

alter table public.property_settings add column if not exists setup_completed boolean not null default false;
alter table public.property_settings add column if not exists preopening_start_date date;
alter table public.property_settings add column if not exists operating_period_end_date date;
alter table public.property_settings add column if not exists default_payroll_tax_rate numeric default 30.2;
alter table public.property_settings add column if not exists default_preopening_payment_owner text default 'Собственник';
alter table public.property_settings add column if not exists default_operational_payment_owner text default 'Объект';
alter table public.property_settings add column if not exists client_contact_name text;
alter table public.property_settings add column if not exists client_contact_email text;
alter table public.property_settings add column if not exists client_contact_phone text;
alter table public.property_settings add column if not exists launch_manager_name text;
alter table public.property_settings add column if not exists launch_manager_email text;

create table if not exists public.brand_settings (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  company_name text not null default 'UPRO GROUP',
  logo_text_or_url text not null default '',
  contact_person text not null default '',
  position text not null default '',
  email text not null default '',
  phone text not null default '',
  document_signature text not null default 'Подготовлено UPRO GROUP',
  primary_color text not null default '#1f6b50',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'Наблюдатель',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.launch_entities (
  id uuid primary key default gen_random_uuid(),
  object_id uuid not null references public.hotel_objects(id) on delete cascade,
  entity_type public.entity_type not null,
  section text not null,
  department_name text,
  title text not null,
  description text not null default '',
  status public.launch_status not null default 'Не начато',
  risk_level public.risk_level not null default 'Средний',
  opening_date_impact text not null default '',
  financial_impact text not null default '',
  operational_risks text not null default '',
  owner_name text not null default '',
  co_owner_name text not null default '',
  due_date date,
  owner_request text not null default '',
  owner_action_required text not null default '',
  today_status text,
  today_update text,
  next_step text,
  last_updated_by text,
  last_status_update_at timestamptz,
  owner_decision text,
  owner_decision_date date,
  owner_decision_comment text,
  upro_recommendation text,
  escalation_required boolean not null default false,
  escalation_reason text,
  upro_position text not null default '',
  memo_required boolean not null default false,
  needs_memo boolean not null default false,
  memo_status text not null default 'Не требуется',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint launch_entities_memo_status_check check (memo_status in ('Не требуется', 'Нужна', 'Создана', 'Сформирована', 'Направлена', 'Отправлена', 'Закрыта'))
);

alter table public.launch_entities add column if not exists owner_action_required text not null default '';
alter table public.launch_entities add column if not exists department_name text;
alter table public.launch_entities add column if not exists today_status text;
alter table public.launch_entities add column if not exists today_update text;
alter table public.launch_entities add column if not exists next_step text;
alter table public.launch_entities add column if not exists last_updated_by text;
alter table public.launch_entities add column if not exists last_status_update_at timestamptz;
alter table public.launch_entities add column if not exists owner_decision text;
alter table public.launch_entities add column if not exists owner_decision_date date;
alter table public.launch_entities add column if not exists owner_decision_comment text;
alter table public.launch_entities add column if not exists upro_recommendation text;
alter table public.launch_entities add column if not exists escalation_required boolean not null default false;
alter table public.launch_entities add column if not exists escalation_reason text;
alter table public.launch_entities add column if not exists memo_required boolean not null default false;
alter table public.launch_entities add column if not exists forwarded_to_client boolean not null default false;
alter table public.launch_entities add column if not exists client_forwarded_at timestamptz;
alter table public.launch_entities add column if not exists client_forwarded_by text;
alter table public.launch_entities add column if not exists client_status text default 'Не передано';
alter table public.launch_entities add column if not exists client_response text;
alter table public.launch_entities add column if not exists client_response_at timestamptz;
alter table public.launch_entities drop constraint if exists launch_entities_memo_status_check;
alter table public.launch_entities add constraint launch_entities_memo_status_check
check (memo_status in ('Не требуется', 'Нужна', 'Создана', 'Сформирована', 'Направлена', 'Отправлена', 'Закрыта'));

create table if not exists public.memos (
  id uuid primary key default gen_random_uuid(),
  memo_number text unique,
  source_entity_id uuid references public.launch_entities(id) on delete cascade,
  source_type text,
  source_id uuid,
  object_id uuid not null references public.hotel_objects(id) on delete cascade,
  recipient text not null default 'Заказчик / собственник',
  sender text not null default 'UPRO GROUP',
  memo_type public.memo_type not null,
  title text not null,
  status public.memo_status not null default 'К отправке',
  essence text not null,
  current_state text not null,
  opening_date_impact text not null,
  financial_impact text not null,
  operational_risks text not null,
  upro_position text not null,
  upro_proposal text not null,
  owner_request text not null,
  owner_decision text not null default '',
  decision_deadline date,
  response_due_date date,
  attachments text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_entity_id)
);

alter table public.memos add column if not exists owner_decision text not null default '';
alter table public.memos add column if not exists memo_number text unique;
alter table public.memos add column if not exists recipient text not null default 'Заказчик / собственник';
alter table public.memos add column if not exists sender text not null default 'UPRO GROUP';
alter table public.memos add column if not exists response_due_date date;
alter table public.memos add column if not exists source_type text;
alter table public.memos add column if not exists source_id uuid;
alter table public.memos add column if not exists forwarded_to_client boolean not null default false;
alter table public.memos add column if not exists client_forwarded_at timestamptz;
alter table public.memos add column if not exists client_forwarded_by text;
alter table public.memos add column if not exists client_status text default 'Не передано';
alter table public.memos add column if not exists client_response text;
alter table public.memos add column if not exists client_response_at timestamptz;
alter table public.memos alter column source_entity_id drop not null;

create table if not exists public.action_items (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  source_type text,
  source_id uuid,
  title text not null,
  description text not null default '',
  responsible text not null default '',
  co_responsible text not null default '',
  due_date date,
  status text not null default 'Новое',
  priority text not null default 'Средний',
  opening_date_impact text not null default '',
  comment text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  constraint action_items_status_check check (status in ('Новое', 'В работе', 'Ожидает собственника', 'Ожидает подрядчика', 'Просрочено', 'Закрыто', 'Снято')),
  constraint action_items_priority_check check (priority in ('Низкий', 'Средний', 'Высокий', 'Критический'))
);

alter table public.action_items add column if not exists forwarded_to_client boolean not null default false;
alter table public.action_items add column if not exists client_forwarded_at timestamptz;
alter table public.action_items add column if not exists client_forwarded_by text;
alter table public.action_items add column if not exists client_status text default 'Не передано';
alter table public.action_items add column if not exists client_response text;
alter table public.action_items add column if not exists client_response_at timestamptz;

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  field_name text not null,
  old_value text not null default '',
  new_value text not null default '',
  changed_by text,
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  report_number text not null,
  report_type text not null default 'Еженедельный отчёт руководителя открытия',
  version_label text not null default 'v1',
  generated_by text not null default 'UPRO GROUP',
  memo_ids text[] not null default '{}',
  budget_line_ids text[] not null default '{}',
  launch_need_ids text[] not null default '{}',
  decision_ids text[] not null default '{}',
  period_start date not null,
  period_end date not null,
  title text not null,
  summary text not null default '',
  body text not null default '',
  status text not null default 'Черновик',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, report_number)
);

alter table public.weekly_reports add column if not exists version_label text not null default 'v1';
alter table public.weekly_reports add column if not exists generated_by text not null default 'UPRO GROUP';
alter table public.weekly_reports add column if not exists status text not null default 'Черновик';
alter table public.weekly_reports add column if not exists report_type text not null default 'Еженедельный отчёт руководителя открытия';
alter table public.weekly_reports add column if not exists memo_ids text[] not null default '{}';
alter table public.weekly_reports add column if not exists budget_line_ids text[] not null default '{}';
alter table public.weekly_reports add column if not exists launch_need_ids text[] not null default '{}';
alter table public.weekly_reports add column if not exists decision_ids text[] not null default '{}';
alter table public.weekly_reports add column if not exists forwarded_to_client boolean not null default false;
alter table public.weekly_reports add column if not exists client_forwarded_at timestamptz;
alter table public.weekly_reports add column if not exists client_forwarded_by text;
alter table public.weekly_reports add column if not exists client_status text default 'Не передано';
alter table public.weekly_reports add column if not exists client_response text;
alter table public.weekly_reports add column if not exists client_response_at timestamptz;
alter table public.weekly_reports alter column status set default 'Черновик';

create table if not exists public.weekly_report_memos (
  id uuid primary key default gen_random_uuid(),
  weekly_report_id uuid not null references public.weekly_reports(id) on delete cascade,
  memo_id uuid not null references public.memos(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (weekly_report_id, memo_id)
);

create table if not exists public.meeting_minutes (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  minute_number text unique,
  meeting_date date not null default current_date,
  title text not null,
  summary text not null default '',
  decisions text not null default '',
  action_items text not null default '',
  risks text not null default '',
  next_steps text not null default '',
  status text not null default 'Черновик',
  sent_at timestamptz,
  closed_at timestamptz,
  approved_by text,
  owner_decisions text,
  upro_position text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meeting_minutes_status_check check (status in ('Черновик', 'Направлен', 'Закрыт'))
);

alter table public.meeting_minutes add column if not exists minute_number text;
alter table public.meeting_minutes add column if not exists sent_at timestamptz;
alter table public.meeting_minutes add column if not exists closed_at timestamptz;
alter table public.meeting_minutes add column if not exists approved_by text;
alter table public.meeting_minutes add column if not exists owner_decisions text;
alter table public.meeting_minutes add column if not exists upro_position text;

create table if not exists public.meeting_agenda_items (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  meeting_id uuid references public.meeting_minutes(id) on delete set null,
  source_type text,
  source_id uuid,
  title text not null,
  description text not null default '',
  discussion_status text not null default 'Не обсуждалось',
  decision_text text not null default '',
  responsible text not null default '',
  due_date date,
  create_action_required boolean not null default false,
  create_memo_required boolean not null default false,
  forward_to_client boolean not null default false,
  include_in_protocol boolean not null default true,
  linked_action_item_id uuid references public.action_items(id) on delete set null,
  linked_memo_id uuid references public.memos(id) on delete set null,
  forwarded_to_client boolean not null default false,
  client_forwarded_at timestamptz,
  client_forwarded_by text,
  client_status text default 'Не передано',
  client_response text,
  client_response_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.meeting_agenda_items add column if not exists include_in_protocol boolean not null default true;
alter table public.meeting_agenda_items add column if not exists linked_action_item_id uuid references public.action_items(id) on delete set null;
alter table public.meeting_agenda_items add column if not exists linked_memo_id uuid references public.memos(id) on delete set null;

create table if not exists public.responsibility_items (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  source_type text,
  source_id uuid,
  direction text not null default '',
  question text not null,
  customer_role text not null default 'информируется',
  management_company_role text not null default 'отвечает',
  contractor_role text not null default 'не участвует',
  department_head_role text not null default 'исполняет',
  responsible text not null default '',
  approver text not null default '',
  informed text not null default '',
  status text not null default 'В работе',
  comment text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.launch_scenarios (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  name text not null,
  description text not null default '',
  conditions text not null default '',
  advantages text not null default '',
  risks text not null default '',
  financial_impact text not null default '',
  customer_decision_required boolean not null default false,
  status text not null default 'Черновик',
  is_active boolean not null default false,
  forwarded_to_client boolean not null default false,
  client_forwarded_at timestamptz,
  client_forwarded_by text,
  client_status text default 'Не передано',
  client_response text,
  client_response_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.meeting_minute_memos (
  id uuid primary key default gen_random_uuid(),
  meeting_minute_id uuid not null references public.meeting_minutes(id) on delete cascade,
  memo_id uuid not null references public.memos(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (meeting_minute_id, memo_id)
);

create table if not exists public.meeting_minute_actions (
  id uuid primary key default gen_random_uuid(),
  meeting_minute_id uuid not null references public.meeting_minutes(id) on delete cascade,
  action_item_id uuid not null references public.action_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (meeting_minute_id, action_item_id)
);

create table if not exists public.launch_item_comments (
  id uuid primary key default gen_random_uuid(),
  launch_entity_id uuid not null references public.launch_entities(id) on delete cascade,
  author_name text not null default 'UPRO GROUP',
  comment_text text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  object_id uuid not null references public.hotel_objects(id) on delete cascade,
  name text not null,
  readiness integer not null default 0 check (readiness between 0 and 100),
  status public.launch_status not null default 'Не начато',
  owner_name text not null default '',
  blocker_count integer not null default 0 check (blocker_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.staffing (
  id uuid primary key default gen_random_uuid(),
  object_id uuid not null references public.hotel_objects(id) on delete cascade,
  department text not null,
  planned integer not null default 0 check (planned >= 0),
  hired integer not null default 0 check (hired >= 0),
  trained integer not null default 0 check (trained >= 0),
  status public.launch_status not null default 'Не начато',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.outlets (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  department_name text not null,
  name text not null,
  outlet_type text not null,
  opening_date date,
  operating_hours text,
  status text not null default 'В работе',
  comment text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.staff_plan_positions (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  department_name text not null,
  outlet_id uuid references public.outlets(id) on delete set null,
  position_name text not null,
  shift_type text not null,
  posts_per_shift numeric not null default 1,
  shifts_per_day numeric not null default 1,
  schedule_pattern text not null,
  planned_headcount numeric not null default 0,
  monthly_salary numeric not null default 0,
  shift_rate numeric,
  tax_rate numeric not null default 30.2,
  start_date date,
  end_date date,
  employment_type text not null,
  status text not null default 'В работе',
  comment text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_plan_schedule_pattern_check check (schedule_pattern in ('5/2', '2/2 день', '2/2 ночь', 'сутки через трое', '1/2', '1/3', '6/1', 'почасовой', 'сезонный', 'по загрузке')),
  constraint staff_plan_employment_type_check check (employment_type in ('штат', 'сезонный', 'аутсорсинг', 'подряд', 'подработка'))
);

create table if not exists public.budget_scenarios (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  name text not null,
  description text not null default '',
  opening_date date not null,
  seasonality_model text not null default '',
  management_fee_model text not null default '',
  winter_mode text,
  status text not null default 'Черновик',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.budget_accounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  parent_code text,
  budget_section text not null,
  department_name text,
  is_preopening boolean not null default false,
  is_operational boolean not null default false,
  is_capex boolean not null default false,
  is_payroll boolean not null default false,
  is_revenue boolean not null default false,
  model_sheet_name text,
  model_row_label text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.budget_versions (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  version_number text not null,
  name text not null,
  description text not null default '',
  status text not null default 'Черновик',
  created_by text,
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, version_number),
  constraint budget_versions_status_check check (status in ('Черновик', 'На согласовании', 'Утверждена', 'Архив'))
);

create table if not exists public.budget_lines (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  scenario_id uuid references public.budget_scenarios(id) on delete set null,
  budget_account_id uuid references public.budget_accounts(id) on delete set null,
  budget_version_id uuid references public.budget_versions(id) on delete set null,
  source_type text,
  source_id uuid,
  period_month date not null,
  budget_type text not null,
  department_name text,
  outlet_name text,
  category text not null,
  item_name text not null,
  amount_without_tax numeric not null default 0,
  tax_amount numeric not null default 0,
  amount_with_tax numeric not null default 0,
  payment_owner text not null default 'Не определено',
  status text not null default 'Черновик',
  owner_decision_required boolean not null default false,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budget_lines_budget_type_check check (budget_type in ('Бюджет запуска', 'Операционный бюджет', 'CapEx', 'OS&E / FF&E', 'Расходы собственника')),
  constraint budget_lines_payment_owner_check check (payment_owner in ('Собственник', 'Объект', 'УК', 'Подрядчик', 'Не определено')),
  constraint budget_lines_status_check check (status in ('Черновик', 'На согласовании', 'Утверждено', 'Отклонено')),
  constraint budget_lines_source_type_check check (source_type is null or source_type in ('staff_plan', 'contract', 'procurement', 'launch_item', 'launch_need', 'risk', 'decision', 'memo', 'manual'))
);

alter table public.budget_lines add column if not exists forwarded_to_client boolean not null default false;
alter table public.budget_lines add column if not exists client_forwarded_at timestamptz;
alter table public.budget_lines add column if not exists client_forwarded_by text;
alter table public.budget_lines add column if not exists client_status text default 'Не передано';
alter table public.budget_lines add column if not exists client_response text;
alter table public.budget_lines add column if not exists client_response_at timestamptz;

create table if not exists public.budget_assumptions (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  scenario_id uuid references public.budget_scenarios(id) on delete set null,
  period_month date not null,
  room_revenue numeric not null default 0,
  total_revenue numeric not null default 0,
  gop numeric not null default 0,
  occupancy numeric,
  adr numeric,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, scenario_id, period_month)
);

create table if not exists public.launch_needs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  source_file text,
  source_sheet text,
  source_row_number int,
  department_name text,
  subdepartment_name text,
  outlet_name text,
  need_group text,
  need_category text,
  need_item text not null,
  quantity numeric,
  unit text,
  unit_price numeric,
  total_amount numeric not null default 0,
  period_month date,
  need_period text,
  budget_type text,
  payment_owner text,
  issued_amount numeric not null default 0,
  paid_amount numeric not null default 0,
  remaining_need_amount numeric not null default 0,
  status text not null default 'Черновик',
  priority text not null default 'Средний',
  critical_for_opening boolean not null default false,
  can_be_deferred boolean not null default false,
  responsible text,
  approver text,
  owner_decision_required boolean not null default false,
  linked_budget_line_id uuid references public.budget_lines(id) on delete set null,
  linked_launch_item_id uuid references public.launch_entities(id) on delete set null,
  linked_memo_id uuid references public.memos(id) on delete set null,
  linked_action_item_id uuid references public.action_items(id) on delete set null,
  delivery_deadline date,
  production_time text,
  delivery_time text,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint launch_needs_status_check check (status in ('Черновик', 'На согласовании', 'Утверждено', 'Заказано', 'Оплачено', 'Получено', 'Отложено', 'Отклонено')),
  constraint launch_needs_priority_check check (priority in ('Низкий', 'Средний', 'Высокий', 'Критический')),
  constraint launch_needs_budget_type_check check (budget_type is null or budget_type in ('Бюджет запуска', 'Операционный бюджет', 'CapEx', 'OS&E / FF&E', 'Расходы собственника')),
  constraint launch_needs_payment_owner_check check (payment_owner is null or payment_owner in ('Собственник', 'Объект', 'УК', 'Подрядчик', 'Не определено'))
);

alter table public.launch_needs add column if not exists forwarded_to_client boolean not null default false;
alter table public.launch_needs add column if not exists client_forwarded_at timestamptz;
alter table public.launch_needs add column if not exists client_forwarded_by text;
alter table public.launch_needs add column if not exists client_status text default 'Не передано';
alter table public.launch_needs add column if not exists client_response text;
alter table public.launch_needs add column if not exists client_response_at timestamptz;

create table if not exists public.communications (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.hotel_objects(id) on delete cascade,
  source_type text,
  source_id uuid,
  recipient_type text not null,
  recipient_name text,
  recipient_email text,
  subject text not null,
  body text not null,
  channel text not null default 'Email',
  status text not null default 'Черновик',
  sent_at timestamptz,
  response_received boolean not null default false,
  response_text text,
  response_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint communications_channel_check check (channel in ('Email', 'Внутренний чат', 'WhatsApp / Telegram вручную', 'Звонок', 'Совещание')),
  constraint communications_status_check check (status in ('Черновик', 'Готово к отправке', 'Отправлено', 'Ответ получен', 'Закрыто'))
);

create index if not exists communications_property_idx on public.communications (property_id, status, channel);

create table if not exists public.budget_line_memos (
  id uuid primary key default gen_random_uuid(),
  budget_line_id uuid not null references public.budget_lines(id) on delete cascade,
  memo_id uuid not null references public.memos(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (budget_line_id, memo_id)
);

create table if not exists public.budget_line_actions (
  id uuid primary key default gen_random_uuid(),
  budget_line_id uuid not null references public.budget_lines(id) on delete cascade,
  action_item_id uuid not null references public.action_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (budget_line_id, action_item_id)
);

create index if not exists launch_entities_object_type_idx on public.launch_entities (object_id, entity_type);
create index if not exists property_settings_property_idx on public.property_settings (property_id);
create index if not exists brand_settings_property_idx on public.brand_settings (property_id);
create index if not exists launch_entities_status_idx on public.launch_entities (status);
create index if not exists launch_entities_risk_idx on public.launch_entities (risk_level);
create index if not exists launch_entities_due_date_idx on public.launch_entities (due_date);
create index if not exists memos_object_status_idx on public.memos (object_id, status);
create index if not exists launch_item_comments_entity_idx on public.launch_item_comments (launch_entity_id, created_at desc);
create index if not exists action_items_property_status_idx on public.action_items (property_id, status);
create index if not exists action_items_due_date_idx on public.action_items (due_date);
create index if not exists audit_log_entity_idx on public.audit_log (entity_type, entity_id, created_at desc);
create unique index if not exists meeting_minutes_minute_number_idx on public.meeting_minutes (minute_number) where minute_number is not null;
create index if not exists meeting_minutes_property_date_idx on public.meeting_minutes (property_id, meeting_date desc);
create index if not exists meeting_minute_memos_minute_idx on public.meeting_minute_memos (meeting_minute_id);
create index if not exists meeting_minute_actions_minute_idx on public.meeting_minute_actions (meeting_minute_id);
create index if not exists meeting_agenda_items_property_idx on public.meeting_agenda_items (property_id, discussion_status);
create index if not exists responsibility_items_property_idx on public.responsibility_items (property_id, direction, status);
create index if not exists launch_scenarios_property_idx on public.launch_scenarios (property_id, status, is_active);
create index if not exists weekly_reports_property_idx on public.weekly_reports (property_id, created_at desc);
create index if not exists weekly_report_memos_report_idx on public.weekly_report_memos (weekly_report_id);
create index if not exists weekly_report_memos_memo_idx on public.weekly_report_memos (memo_id);
create index if not exists departments_object_idx on public.departments (object_id);
create index if not exists staffing_object_idx on public.staffing (object_id);
create index if not exists outlets_property_idx on public.outlets (property_id, department_name);
create index if not exists staff_plan_positions_property_idx on public.staff_plan_positions (property_id, department_name);
create index if not exists staff_plan_positions_outlet_idx on public.staff_plan_positions (outlet_id);
create index if not exists budget_scenarios_property_idx on public.budget_scenarios (property_id, status);
create index if not exists budget_accounts_code_idx on public.budget_accounts (code);
create index if not exists budget_accounts_section_idx on public.budget_accounts (budget_section, sort_order);
create index if not exists budget_versions_property_idx on public.budget_versions (property_id, status);
create index if not exists budget_lines_property_period_idx on public.budget_lines (property_id, period_month);
create index if not exists budget_lines_type_idx on public.budget_lines (budget_type, status);
create index if not exists budget_lines_source_idx on public.budget_lines (source_type, source_id);
create index if not exists budget_lines_account_idx on public.budget_lines (budget_account_id);
create index if not exists budget_lines_version_idx on public.budget_lines (budget_version_id);
create index if not exists budget_assumptions_property_period_idx on public.budget_assumptions (property_id, period_month);
create index if not exists launch_needs_property_idx on public.launch_needs (property_id, status);
create index if not exists launch_needs_period_idx on public.launch_needs (period_month, payment_owner);
create index if not exists launch_needs_department_idx on public.launch_needs (department_name, need_category);
create index if not exists launch_needs_links_idx on public.launch_needs (linked_budget_line_id, linked_launch_item_id);
create index if not exists budget_line_memos_line_idx on public.budget_line_memos (budget_line_id);
create index if not exists budget_line_actions_line_idx on public.budget_line_actions (budget_line_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_hotel_objects_updated_at on public.hotel_objects;
create trigger set_hotel_objects_updated_at before update on public.hotel_objects
for each row execute function public.set_updated_at();

drop trigger if exists set_property_settings_updated_at on public.property_settings;
create trigger set_property_settings_updated_at before update on public.property_settings
for each row execute function public.set_updated_at();

drop trigger if exists set_brand_settings_updated_at on public.brand_settings;
create trigger set_brand_settings_updated_at before update on public.brand_settings
for each row execute function public.set_updated_at();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_launch_entities_updated_at on public.launch_entities;
create trigger set_launch_entities_updated_at before update on public.launch_entities
for each row execute function public.set_updated_at();

drop trigger if exists set_memos_updated_at on public.memos;
create trigger set_memos_updated_at before update on public.memos
for each row execute function public.set_updated_at();

drop trigger if exists set_action_items_updated_at on public.action_items;
create trigger set_action_items_updated_at before update on public.action_items
for each row execute function public.set_updated_at();

drop trigger if exists set_weekly_reports_updated_at on public.weekly_reports;
create trigger set_weekly_reports_updated_at before update on public.weekly_reports
for each row execute function public.set_updated_at();

drop trigger if exists set_meeting_minutes_updated_at on public.meeting_minutes;
create trigger set_meeting_minutes_updated_at before update on public.meeting_minutes
for each row execute function public.set_updated_at();

drop trigger if exists set_meeting_agenda_items_updated_at on public.meeting_agenda_items;
create trigger set_meeting_agenda_items_updated_at before update on public.meeting_agenda_items
for each row execute function public.set_updated_at();

drop trigger if exists set_responsibility_items_updated_at on public.responsibility_items;
create trigger set_responsibility_items_updated_at before update on public.responsibility_items
for each row execute function public.set_updated_at();

drop trigger if exists set_launch_scenarios_updated_at on public.launch_scenarios;
create trigger set_launch_scenarios_updated_at before update on public.launch_scenarios
for each row execute function public.set_updated_at();

drop trigger if exists set_departments_updated_at on public.departments;
create trigger set_departments_updated_at before update on public.departments
for each row execute function public.set_updated_at();

drop trigger if exists set_staffing_updated_at on public.staffing;
create trigger set_staffing_updated_at before update on public.staffing
for each row execute function public.set_updated_at();

drop trigger if exists set_outlets_updated_at on public.outlets;
create trigger set_outlets_updated_at before update on public.outlets
for each row execute function public.set_updated_at();

drop trigger if exists set_staff_plan_positions_updated_at on public.staff_plan_positions;
create trigger set_staff_plan_positions_updated_at before update on public.staff_plan_positions
for each row execute function public.set_updated_at();

drop trigger if exists set_budget_scenarios_updated_at on public.budget_scenarios;
create trigger set_budget_scenarios_updated_at before update on public.budget_scenarios
for each row execute function public.set_updated_at();

drop trigger if exists set_budget_accounts_updated_at on public.budget_accounts;
create trigger set_budget_accounts_updated_at before update on public.budget_accounts
for each row execute function public.set_updated_at();

drop trigger if exists set_budget_versions_updated_at on public.budget_versions;
create trigger set_budget_versions_updated_at before update on public.budget_versions
for each row execute function public.set_updated_at();

drop trigger if exists set_budget_lines_updated_at on public.budget_lines;
create trigger set_budget_lines_updated_at before update on public.budget_lines
for each row execute function public.set_updated_at();

drop trigger if exists set_budget_assumptions_updated_at on public.budget_assumptions;
create trigger set_budget_assumptions_updated_at before update on public.budget_assumptions
for each row execute function public.set_updated_at();

drop trigger if exists set_launch_needs_updated_at on public.launch_needs;
create trigger set_launch_needs_updated_at before update on public.launch_needs
for each row execute function public.set_updated_at();

alter table public.hotel_objects enable row level security;
alter table public.property_settings enable row level security;
alter table public.brand_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.launch_entities enable row level security;
alter table public.memos enable row level security;
alter table public.launch_item_comments enable row level security;
alter table public.action_items enable row level security;
alter table public.audit_log enable row level security;
alter table public.weekly_reports enable row level security;
alter table public.weekly_report_memos enable row level security;
alter table public.meeting_minutes enable row level security;
alter table public.meeting_minute_memos enable row level security;
alter table public.meeting_minute_actions enable row level security;
alter table public.meeting_agenda_items enable row level security;
alter table public.responsibility_items enable row level security;
alter table public.launch_scenarios enable row level security;
alter table public.departments enable row level security;
alter table public.staffing enable row level security;
alter table public.outlets enable row level security;
alter table public.staff_plan_positions enable row level security;
alter table public.budget_scenarios enable row level security;
alter table public.budget_accounts enable row level security;
alter table public.budget_versions enable row level security;
alter table public.budget_lines enable row level security;
alter table public.budget_assumptions enable row level security;
alter table public.launch_needs enable row level security;
alter table public.communications enable row level security;
alter table public.budget_line_memos enable row level security;
alter table public.budget_line_actions enable row level security;

drop policy if exists "Authenticated users can read hotel objects" on public.hotel_objects;
create policy "Authenticated users can read hotel objects"
on public.hotel_objects for select to authenticated using (true);

drop policy if exists "Managers can manage hotel objects" on public.hotel_objects;
create policy "Managers can manage hotel objects"
on public.hotel_objects for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер')
  )
);

drop policy if exists "Authenticated users can read property settings" on public.property_settings;
create policy "Authenticated users can read property settings"
on public.property_settings for select to authenticated using (true);

drop policy if exists "Managers can manage property settings" on public.property_settings;
create policy "Managers can manage property settings"
on public.property_settings for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер')
  )
);

drop policy if exists "Authenticated users can read brand settings" on public.brand_settings;
create policy "Authenticated users can read brand settings"
on public.brand_settings for select to authenticated using (true);

drop policy if exists "Managers can manage brand settings" on public.brand_settings;
create policy "Managers can manage brand settings"
on public.brand_settings for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер')
  )
);

drop policy if exists "Users can read profiles" on public.profiles;
create policy "Users can read profiles" on public.profiles
for select to authenticated using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Authenticated users can read launch data" on public.launch_entities;
create policy "Authenticated users can read launch data" on public.launch_entities
for select to authenticated using (true);

drop policy if exists "Team can manage launch entities" on public.launch_entities;
create policy "Team can manage launch entities" on public.launch_entities
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы', 'Исполнитель')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы', 'Исполнитель')
  )
);

drop policy if exists "Authenticated users can read memos" on public.memos;
create policy "Authenticated users can read memos" on public.memos
for select to authenticated using (true);

drop policy if exists "Team can manage memos" on public.memos;
create policy "Team can manage memos" on public.memos
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read meeting agenda items" on public.meeting_agenda_items;
create policy "Authenticated users can read meeting agenda items"
on public.meeting_agenda_items for select to authenticated using (true);

drop policy if exists "Managers can manage meeting agenda items" on public.meeting_agenda_items;
create policy "Managers can manage meeting agenda items"
on public.meeting_agenda_items for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read responsibility items" on public.responsibility_items;
create policy "Authenticated users can read responsibility items"
on public.responsibility_items for select to authenticated using (true);

drop policy if exists "Managers can manage responsibility items" on public.responsibility_items;
create policy "Managers can manage responsibility items"
on public.responsibility_items for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read launch scenarios" on public.launch_scenarios;
create policy "Authenticated users can read launch scenarios"
on public.launch_scenarios for select to authenticated using (true);

drop policy if exists "Managers can manage launch scenarios" on public.launch_scenarios;
create policy "Managers can manage launch scenarios"
on public.launch_scenarios for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read launch comments" on public.launch_item_comments;
create policy "Authenticated users can read launch comments" on public.launch_item_comments
for select to authenticated using (true);

drop policy if exists "Team can manage launch comments" on public.launch_item_comments;
create policy "Team can manage launch comments" on public.launch_item_comments
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы', 'Исполнитель')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы', 'Исполнитель')
  )
);

drop policy if exists "Authenticated users can read action items" on public.action_items;
create policy "Authenticated users can read action items" on public.action_items
for select to authenticated using (true);

drop policy if exists "Team can manage action items" on public.action_items;
create policy "Team can manage action items" on public.action_items
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы', 'Исполнитель')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы', 'Исполнитель')
  )
);

drop policy if exists "Authenticated users can read audit log" on public.audit_log;
create policy "Authenticated users can read audit log" on public.audit_log
for select to authenticated using (true);

drop policy if exists "Team can insert audit log" on public.audit_log;
create policy "Team can insert audit log" on public.audit_log
for insert to authenticated
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы', 'Исполнитель')
  )
);

drop policy if exists "Authenticated users can read weekly reports" on public.weekly_reports;
create policy "Authenticated users can read weekly reports" on public.weekly_reports
for select to authenticated using (true);

drop policy if exists "Team can manage weekly reports" on public.weekly_reports;
create policy "Team can manage weekly reports" on public.weekly_reports
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read weekly report memos" on public.weekly_report_memos;
create policy "Authenticated users can read weekly report memos" on public.weekly_report_memos
for select to authenticated using (true);

drop policy if exists "Team can manage weekly report memos" on public.weekly_report_memos;
create policy "Team can manage weekly report memos" on public.weekly_report_memos
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read meeting minutes" on public.meeting_minutes;
create policy "Authenticated users can read meeting minutes" on public.meeting_minutes
for select to authenticated using (true);

drop policy if exists "Team can manage meeting minutes" on public.meeting_minutes;
create policy "Team can manage meeting minutes" on public.meeting_minutes
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read meeting minute memos" on public.meeting_minute_memos;
create policy "Authenticated users can read meeting minute memos" on public.meeting_minute_memos
for select to authenticated using (true);

drop policy if exists "Team can manage meeting minute memos" on public.meeting_minute_memos;
create policy "Team can manage meeting minute memos" on public.meeting_minute_memos
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read meeting minute actions" on public.meeting_minute_actions;
create policy "Authenticated users can read meeting minute actions" on public.meeting_minute_actions
for select to authenticated using (true);

drop policy if exists "Team can manage meeting minute actions" on public.meeting_minute_actions;
create policy "Team can manage meeting minute actions" on public.meeting_minute_actions
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read departments" on public.departments;
create policy "Authenticated users can read departments" on public.departments
for select to authenticated using (true);

drop policy if exists "Authenticated users can read staffing" on public.staffing;
create policy "Authenticated users can read staffing" on public.staffing
for select to authenticated using (true);

drop policy if exists "Managers can manage departments" on public.departments;
create policy "Managers can manage departments" on public.departments
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Managers can manage staffing" on public.staffing;
create policy "Managers can manage staffing" on public.staffing
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read outlets" on public.outlets;
create policy "Authenticated users can read outlets" on public.outlets
for select to authenticated using (true);

drop policy if exists "Managers can manage outlets" on public.outlets;
create policy "Managers can manage outlets" on public.outlets
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read staff plan positions" on public.staff_plan_positions;
create policy "Authenticated users can read staff plan positions" on public.staff_plan_positions
for select to authenticated using (true);

drop policy if exists "Managers can manage staff plan positions" on public.staff_plan_positions;
create policy "Managers can manage staff plan positions" on public.staff_plan_positions
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read budget scenarios" on public.budget_scenarios;
create policy "Authenticated users can read budget scenarios" on public.budget_scenarios
for select to authenticated using (true);

drop policy if exists "Managers can manage budget scenarios" on public.budget_scenarios;
create policy "Managers can manage budget scenarios" on public.budget_scenarios
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read budget accounts" on public.budget_accounts;
create policy "Authenticated users can read budget accounts" on public.budget_accounts
for select to authenticated using (true);

drop policy if exists "Managers can manage budget accounts" on public.budget_accounts;
create policy "Managers can manage budget accounts" on public.budget_accounts
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read budget versions" on public.budget_versions;
create policy "Authenticated users can read budget versions" on public.budget_versions
for select to authenticated using (true);

drop policy if exists "Managers can manage budget versions" on public.budget_versions;
create policy "Managers can manage budget versions" on public.budget_versions
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read budget lines" on public.budget_lines;
create policy "Authenticated users can read budget lines" on public.budget_lines
for select to authenticated using (true);

drop policy if exists "Managers can manage budget lines" on public.budget_lines;
create policy "Managers can manage budget lines" on public.budget_lines
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read budget assumptions" on public.budget_assumptions;
create policy "Authenticated users can read budget assumptions" on public.budget_assumptions
for select to authenticated using (true);

drop policy if exists "Managers can manage budget assumptions" on public.budget_assumptions;
create policy "Managers can manage budget assumptions" on public.budget_assumptions
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read launch needs" on public.launch_needs;
create policy "Authenticated users can read launch needs" on public.launch_needs
for select to authenticated using (true);

drop policy if exists "Managers can manage launch needs" on public.launch_needs;
create policy "Managers can manage launch needs" on public.launch_needs
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read communications" on public.communications;
create policy "Authenticated users can read communications" on public.communications
for select to authenticated using (true);

drop policy if exists "Managers can manage communications" on public.communications;
create policy "Managers can manage communications" on public.communications
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read budget line memos" on public.budget_line_memos;
create policy "Authenticated users can read budget line memos" on public.budget_line_memos
for select to authenticated using (true);

drop policy if exists "Managers can manage budget line memos" on public.budget_line_memos;
create policy "Managers can manage budget line memos" on public.budget_line_memos
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);

drop policy if exists "Authenticated users can read budget line actions" on public.budget_line_actions;
create policy "Authenticated users can read budget line actions" on public.budget_line_actions
for select to authenticated using (true);

drop policy if exists "Managers can manage budget line actions" on public.budget_line_actions;
create policy "Managers can manage budget line actions" on public.budget_line_actions
for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role in ('Собственник', 'Управляющая компания', 'Генеральный менеджер', 'Руководитель службы')
  )
);
