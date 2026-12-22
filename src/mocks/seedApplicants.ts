import {
  APPLICANT_OWNERS,
  APPLICANT_ROLES,
  EVALUATION_TYPES,
  type Applicant,
  type ApplicantStage,
  type ApplicantTimelineEvent,
  type Position,
} from '../features/recruitment-board/model/applicant.types'
import { getLocalDateString, STAGES } from '../features/recruitment-board/model/stages'
import { stageLabel } from '../features/recruitment-board/model/viewLabels'
import { DEFAULT_APPLICANT_SEED_SIZE } from './mockConfig'

const APPLICANT_NAMES = [
  '김민지',
  'Alex Kim',
  '이서준',
  'Jordan Lee',
  '박소연',
  'Mina Patel',
  '최유나',
  'Sam Wilson',
  '정도윤',
  'Taylor Chen',
  '강수빈',
  'Jamie Park',
  '윤지호',
  'Morgan Davis',
  '임하은',
  'Casey Nguyen',
  '한지우',
  'Riley Brown',
  '오예린',
  'Avery Singh',
  '서준호',
  'Cameron Miller',
  '신수아',
  'Drew Garcia',
  '권태현',
  'Robin Choi',
  '황나연',
  'Dana Lopez',
  '안현우',
  'Quinn Smith',
]

const pad = (value: number) => String(value).padStart(2, '0')

function addDays(today: string, offset: number) {
  const [year, month, date] = today.split('-').map(Number)
  const value = new Date(year, month - 1, date)
  value.setDate(value.getDate() + offset)
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}

export function createSeedPositions(today = getLocalDateString()): Position[] {
  return [
    {
      id: 'position-frontend',
      title: 'Frontend Engineer',
      role: 'Frontend Developer',
      department: 'Product',
      requiredCount: 3,
      deadline: addDays(today, 30),
      status: 'OPEN',
    },
    {
      id: 'position-backend',
      title: 'Backend Engineer',
      role: 'Backend Developer',
      department: 'Platform',
      requiredCount: 2,
      deadline: addDays(today, 21),
      status: 'OPEN',
    },
    {
      id: 'position-design',
      title: 'Product Designer',
      role: 'Product Designer',
      department: 'Design',
      requiredCount: 1,
      deadline: addDays(today, 14),
      status: 'OPEN',
    },
    {
      id: 'position-pm',
      title: 'Product Manager',
      role: 'Product Manager',
      department: 'Product',
      requiredCount: 2,
      deadline: addDays(today, 45),
      status: 'PAUSED',
    },
    {
      id: 'position-data',
      title: 'Data Analyst',
      role: 'Data Analyst',
      department: 'Data',
      requiredCount: 1,
      deadline: addDays(today, 10),
      status: 'OPEN',
    },
    {
      id: 'position-qa',
      title: 'QA Engineer',
      role: 'QA Engineer',
      department: 'Engineering',
      requiredCount: 1,
      deadline: addDays(today, -10),
      status: 'CLOSED',
    },
  ]
}

export const SEED_POSITIONS = createSeedPositions()

const SEED_NOTES = [
  '포트폴리오 확인 완료',
  '1차 면접에서 협업 경험 확인 필요',
  '희망 연봉 범위 확인함',
  '이전 직장 퇴사 시기 확인 필요',
  '과제 전형 결과 양호',
]

const SEED_REJECTION_REASONS = ['직무 적합도 부족', '면접 평가 미흡', '처우 조건 불일치']

const STAGE_PATH: ApplicantStage[] = ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER', 'HIRED']

export function createSeedApplicants(
  size = DEFAULT_APPLICANT_SEED_SIZE,
  today = getLocalDateString(),
): Applicant[] {
  return Array.from({ length: size }, (_, index) => {
    const number = index + 1
    const role = APPLICANT_ROLES[index % APPLICANT_ROLES.length]
    const stage = STAGES[index % STAGES.length].code
    const position = SEED_POSITIONS[index % SEED_POSITIONS.length]
    const owner = APPLICANT_OWNERS[index % APPLICANT_OWNERS.length]
    // 1~8 weeks ago, so every transition below fits between the applied day and today.
    const daysAgo = 7 + ((index * 7) % 50)
    const appliedDay = addDays(today, -daysAgo)
    const rejectedFrom = Math.floor(index / STAGES.length) % 3
    const path =
      stage === 'REJECTED'
        ? [...STAGE_PATH.slice(0, rejectedFrom + 1), stage]
        : STAGE_PATH.slice(0, STAGE_PATH.indexOf(stage) + 1)
    const timeline: ApplicantTimelineEvent[] = [
      {
        id: `timeline-${number}-1`,
        at: appliedDay,
        actor: owner,
        toStage: 'DOCUMENT_REVIEW',
        label: '지원서 접수',
      },
      ...path.slice(1).map((toStage, step) => ({
        id: `timeline-${number}-${step + 2}`,
        at: addDays(appliedDay, Math.floor(((step + 1) * daysAgo) / path.length)),
        actor: owner,
        fromStage: path[step],
        toStage,
        rejectionReason:
          toStage === 'REJECTED'
            ? SEED_REJECTION_REASONS[rejectedFrom % SEED_REJECTION_REASONS.length]
            : undefined,
        label: `${stageLabel(path[step])} → ${stageLabel(toStage)}`,
      })),
    ]
    const isTodayInterview = stage === 'INTERVIEW' && index % 3 === 1
    const schedule =
      stage === 'INTERVIEW' && index % 4 !== 0
        ? {
            date: isTodayInterview ? today : addDays(today, 1 + (index % 7)),
            startTime: `${pad(9 + (index % 8))}:00`,
            endTime: `${pad(10 + (index % 8))}:00`,
            format: index % 2 === 0 ? ('VIDEO' as const) : ('ONSITE' as const),
            interviewer: APPLICANT_OWNERS[(index + 1) % APPLICANT_OWNERS.length],
          }
        : null
    const evaluationType = EVALUATION_TYPES[index % EVALUATION_TYPES.length]
    const evaluations = [
      {
        id: `evaluation-${number}`,
        type: evaluationType,
        status: index % 5 === 0 ? ('PENDING' as const) : ('SUBMITTED' as const),
        dueDate: index % 7 === 0 ? addDays(today, -2) : addDays(today, 1 + (index % 12)),
        reviewer: APPLICANT_OWNERS[index % APPLICANT_OWNERS.length],
        score: index % 5 === 0 ? undefined : 70 + (index % 26),
        comment: index % 5 === 0 ? undefined : '다음 면접에서 협업 경험을 확인합니다.',
      },
    ]

    return {
      id: `applicant-${String(number).padStart(3, '0')}`,
      name:
        index < APPLICANT_NAMES.length
          ? APPLICANT_NAMES[index]
          : `${APPLICANT_NAMES[index % APPLICANT_NAMES.length]} ${number}`,
      role,
      appliedAt: `${appliedDay}T09:00:00.000Z`,
      stage,
      email: `applicant${number}@example.com`,
      phone: `010-${String(1000 + (index % 9000)).padStart(4, '0')}-${String(1000 + ((index * 7) % 9000)).padStart(4, '0')}`,
      experienceYears: (index % 10) + 1,
      skills: [role.split(' ')[0], 'Communication'],
      note: SEED_NOTES[index % SEED_NOTES.length],
      owner,
      positionId: position.id,
      nextAction:
        stage === 'INTERVIEW'
          ? schedule
            ? '면접 준비'
            : '면접 일정 등록'
          : stage === 'OFFER'
            ? '오퍼 발송'
            : stage === 'HIRED'
              ? '입사 안내'
              : '서류 검토',
      dueDate: index % 7 === 0 ? addDays(today, -2) : addDays(today, 1 + (index % 12)),
      schedule,
      evaluations,
      notes: [
        {
          id: `note-${number}`,
          author: owner,
          createdAt: timeline[timeline.length - 1].at,
          text: SEED_NOTES[(index + 2) % SEED_NOTES.length],
        },
      ],
      rejectionReason: timeline.at(-1)?.rejectionReason,
      timeline,
    }
  })
}
