import {
  APPLICANT_OWNERS,
  APPLICANT_ROLES,
  type Applicant,
  type ApplicantStage,
  type ApplicantTimelineEvent,
  type EvaluationType,
  type Position,
} from '../features/recruitment-board/model/applicant.types'
import {
  getLocalDateString,
  isTerminalStage,
  STAGE_EVALUATION_TYPES,
  STAGES,
} from '../features/recruitment-board/model/stages'
import { stageLabel } from '../features/recruitment-board/model/viewLabels'
import { DEFAULT_APPLICANT_SEED_SIZE } from './mockConfig'

// 성 25개와 이름 40개를 엇갈려 1,000명까지 겹치지 않는다. 담당자와 같은 이름은 나오지 않는다.
const FAMILY_NAMES = [...'김이최정강조윤장임한오서신권황안송류전홍고문양손배']
const GIVEN_NAMES = (
  '민지 서연 도현 하윤 지훈 수빈 지호 하은 지우 예린 ' +
  '준호 수아 태현 나연 현우 은서 우진 다인 승민 예진 ' +
  '민재 소윤 승우 가은 재현 서윤 지안 준영 채원 동현 ' +
  '유나 성민 지은 민수 혜진 상우 지현 건우 수진 정훈'
).split(' ')

function seedName(index: number) {
  const family = index % FAMILY_NAMES.length
  const round = Math.floor(index / FAMILY_NAMES.length)
  return FAMILY_NAMES[family] + GIVEN_NAMES[(round + family * 7) % GIVEN_NAMES.length]
}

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
      title: '프론트엔드 개발자',
      role: '프론트엔드 개발자',
      department: 'Product',
      requiredCount: 3,
      deadline: addDays(today, 30),
      status: 'OPEN',
    },
    {
      id: 'position-backend',
      title: '백엔드 개발자',
      role: '백엔드 개발자',
      department: 'Platform',
      requiredCount: 2,
      deadline: addDays(today, 21),
      status: 'OPEN',
    },
    {
      id: 'position-design',
      title: '프로덕트 디자이너',
      role: '프로덕트 디자이너',
      department: 'Design',
      requiredCount: 1,
      deadline: addDays(today, 14),
      status: 'OPEN',
    },
    {
      id: 'position-pm',
      title: '프로덕트 매니저',
      role: '프로덕트 매니저',
      department: 'Product',
      requiredCount: 2,
      deadline: addDays(today, 45),
      status: 'PAUSED',
    },
    {
      id: 'position-data',
      title: '데이터 분석가',
      role: '데이터 분석가',
      department: 'Data',
      requiredCount: 1,
      deadline: addDays(today, 10),
      status: 'OPEN',
    },
    {
      id: 'position-qa',
      title: 'QA 엔지니어',
      role: 'QA 엔지니어',
      department: 'Engineering',
      requiredCount: 1,
      deadline: addDays(today, -10),
      status: 'CLOSED',
    },
  ]
}

export const SEED_POSITIONS = createSeedPositions()

// 진행 중인 단계와 끝난 단계의 메모를 따로 둬, 종료된 지원자에게 할 일처럼 읽히는 메모가 붙지 않게 한다.
const SEED_NOTES: Record<ApplicantStage, [string, string]> = {
  DOCUMENT_REVIEW: ['포트폴리오 확인 완료', '과제 전형 결과 양호'],
  INTERVIEW: ['1차 면접에서 협업 경험 확인 필요', '이전 직장 퇴사 시기 확인 필요'],
  OFFER: ['희망 연봉 범위 확인함', '이전 직장 퇴사 시기 확인 필요'],
  HIRED: ['처우 조건 합의 완료', '입사일 확정'],
  REJECTED: ['불합격 안내 완료', '결과 안내 메일 발송'],
}

const SEED_REJECTION_REASONS = ['직무 적합도 부족', '면접 평가 미흡', '처우 조건 불일치']

// 단계를 통과했거나 현재 단계에서 평가를 마친 문장과, 그 단계에서 불합격한 문장.
const SEED_EVALUATION_COMMENTS: Record<EvaluationType, { pass: [string, string]; fail: string }> = {
  SCREEN: {
    pass: [
      '경력과 프로젝트 경험이 직무 요건에 맞습니다.',
      '포트폴리오에서 문제 해결 과정이 잘 드러납니다.',
    ],
    fail: '직무 관련 경력이 요건에 미치지 못합니다.',
  },
  INTERVIEW: {
    pass: ['협업 경험과 의사소통이 좋았습니다.', '기술 질문에 근거를 들어 답했습니다.'],
    fail: '기술 질문 답변이 기대 수준에 미치지 못했습니다.',
  },
  FINAL: {
    pass: ['최종 검토에서 채용 의견이 모였습니다.', '제안할 처우 조건을 정리했습니다.'],
    fail: '희망 연봉과 제안 조건의 차이를 좁히지 못했습니다.',
  },
}

const STAGE_PATH: ApplicantStage[] = ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER', 'HIRED']

// 30명 한 묶음의 단계 배치를 STAGES 순번으로 적었다(0 서류검토 9명, 1 면접 7명, 2 처우협의 4명,
// 3 최종합격 3명, 4 불합격 7명). 1,000건 모드도 이 순서를 되풀이해 같은 비율이 된다.
const STAGE_CYCLE = [
  0, 1, 2, 3, 4, 0, 1, 4, 0, 1, 2, 0, 4, 1, 0, 3, 4, 0, 1, 2, 0, 4, 1, 0, 4, 2, 1, 3, 0, 4,
].map((order) => STAGES[order].code)

// 면접 단계 7명의 면접일(오늘 기준 일수). null은 일정 미등록, 음수는 이미 치른 면접이다.
const INTERVIEW_DAY_OFFSETS = [0, null, -2, -2, 5, 2, 1]

export function createSeedApplicants(
  size = DEFAULT_APPLICANT_SEED_SIZE,
  today = getLocalDateString(),
): Applicant[] {
  return Array.from({ length: size }, (_, index) => {
    const number = index + 1
    const cycleIndex = index % STAGE_CYCLE.length
    const role = APPLICANT_ROLES[index % APPLICANT_ROLES.length]
    const stage = STAGE_CYCLE[cycleIndex]
    // 같은 단계 안에서 몇 번째인지에 따라 평가·일정·기한 상태를 나눈다.
    const ordinal = STAGE_CYCLE.slice(0, cycleIndex).filter((item) => item === stage).length
    const position = SEED_POSITIONS[index % SEED_POSITIONS.length]
    const owner = APPLICANT_OWNERS[index % APPLICANT_OWNERS.length]
    const interviewer = APPLICANT_OWNERS[(index + 1) % APPLICANT_OWNERS.length]
    // 1~8 weeks ago, so every transition below fits between the applied day and today.
    const daysAgo = 7 + ((index * 7) % 50)
    const appliedDay = addDays(today, -daysAgo)
    const rejectedFrom = index % 3
    const path =
      stage === 'REJECTED'
        ? [...STAGE_PATH.slice(0, rejectedFrom + 1), stage]
        : STAGE_PATH.slice(0, STAGE_PATH.indexOf(stage) + 1)
    // enteredAt[step] is the day the applicant entered path[step].
    const enteredAt = path.map((_, step) =>
      addDays(appliedDay, Math.floor((step * daysAgo) / path.length)),
    )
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
        at: enteredAt[step + 1],
        actor: owner,
        fromStage: path[step],
        toStage,
        rejectionReason: toStage === 'REJECTED' ? SEED_REJECTION_REASONS[rejectedFrom] : undefined,
        label: `${stageLabel(path[step])} → ${stageLabel(toStage)}`,
      })),
    ]

    const interviewStep = path.indexOf('INTERVIEW')
    const interviewLeftAt = enteredAt[interviewStep + 1]
    const interviewOffset = stage === 'INTERVIEW' ? INTERVIEW_DAY_OFFSETS[ordinal] : null
    const interviewDate =
      interviewStep < 0
        ? undefined
        : interviewLeftAt
          ? addDays(interviewLeftAt, -1)
          : interviewOffset === null
            ? undefined
            : addDays(today, interviewOffset)
    const interviewDone = Boolean(interviewDate && interviewDate < today)
    const schedule = interviewDate
      ? {
          date: interviewDate,
          startTime: `${pad(9 + (index % 8))}:00`,
          endTime: `${pad(10 + (index % 8))}:00`,
          format: index % 2 === 0 ? ('VIDEO' as const) : ('ONSITE' as const),
          interviewer,
          ...(interviewDone ? { status: 'COMPLETED' as const } : {}),
          ...(stage === 'INTERVIEW' ? {} : { active: false }),
        }
      : null

    // 현재 단계의 평가는 절반만 끝나 있고, 면접 평가는 면접을 치른 뒤에만 끝난다.
    const evaluated = ordinal % 2 === 1 && (stage !== 'INTERVIEW' || interviewDone)
    const dueOffset =
      stage !== 'INTERVIEW'
        ? ordinal % 5 === 0
          ? -2
          : 1 + (index % 12)
        : interviewOffset === null
          ? 1
          : interviewOffset >= 0
            ? interviewOffset
            : evaluated
              ? 2
              : interviewOffset + 1
    const due = addDays(today, dueOffset)
    const evaluations = path.flatMap((pathStage, step) => {
      const type = STAGE_EVALUATION_TYPES[pathStage]
      if (!type) return []
      // 지나온 단계의 평가는 다음 단계로 넘어간 날에, 현재 단계에서 끝낸 평가는 어제 제출됐다.
      const leftAt = enteredAt[step + 1]
      const failed = path[step + 1] === 'REJECTED'
      const submittedAt = leftAt ?? (evaluated ? addDays(today, -1) : undefined)
      return [
        {
          id: `evaluation-${number}-${type.toLowerCase()}`,
          type,
          status: submittedAt ? ('SUBMITTED' as const) : ('PENDING' as const),
          dueDate: submittedAt ?? due,
          reviewer: type === 'INTERVIEW' ? interviewer : owner,
          ...(submittedAt
            ? {
                score: failed ? 52 + (index % 14) : 78 + ((index + step * 5) % 18),
                comment: failed
                  ? SEED_EVALUATION_COMMENTS[type].fail
                  : SEED_EVALUATION_COMMENTS[type].pass[index % 2],
                submittedAt,
              }
            : {}),
          ...(leftAt ? { active: false } : {}),
        },
      ]
    })

    return {
      id: `applicant-${String(number).padStart(3, '0')}`,
      name: seedName(index),
      role,
      appliedAt: `${appliedDay}T09:00:00.000Z`,
      stage,
      email: `applicant${number}@example.com`,
      phone: `010-${String(1000 + (index % 9000)).padStart(4, '0')}-${String(1000 + ((index * 7) % 9000)).padStart(4, '0')}`,
      experienceYears: (index % 10) + 1,
      skills: [role.split(' ')[0], '협업'],
      note: SEED_NOTES[stage][index % 2],
      owner,
      positionId: position.id,
      nextAction:
        stage === 'INTERVIEW'
          ? interviewDone
            ? '면접 결과 정리'
            : schedule
              ? '면접 준비'
              : '면접 일정 등록'
          : stage === 'OFFER'
            ? '오퍼 발송'
            : stage === 'DOCUMENT_REVIEW'
              ? '서류 검토'
              : undefined,
      dueDate: isTerminalStage(stage) ? undefined : due,
      schedule,
      evaluations,
      notes: [
        {
          id: `note-${number}`,
          author: owner,
          createdAt: timeline[timeline.length - 1].at,
          text: SEED_NOTES[stage][(index + 1) % 2],
        },
      ],
      rejectionReason: timeline.at(-1)?.rejectionReason,
      timeline,
    }
  })
}
