import {
  APPLICANT_OWNERS,
  APPLICANT_ROLES,
  type Applicant,
  type ApplicantRole,
  type ApplicantStage,
  type ApplicantTimelineEvent,
  type EvaluationType,
  type Position,
  type RequirementJudgement,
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

// 요건 이름과, 시드 평가가 이력서에서 그 요건을 확인하는 기준: 숫자는 경력 연수, 글자는 그중 하나가 있으면 되는 기술 이름.
type SeedRequirement = [name: string, years: number, ...skills: string[]]
export const SEED_REQUIREMENTS: Record<
  ApplicantRole,
  { must: SeedRequirement[]; nice: SeedRequirement[] }
> = {
  '프론트엔드 개발자': {
    must: [
      ['React 3년 이상', 3, 'React'],
      ['TypeScript', 0, 'TypeScript'],
      ['웹 접근성', 0, '웹 접근성'],
    ],
    nice: [
      ['디자인 시스템', 0, '디자인 시스템'],
      ['성능 최적화', 0, '성능 최적화'],
    ],
  },
  '백엔드 개발자': {
    must: [
      ['서버 개발 4년 이상', 4],
      ['RDB 설계', 0, 'PostgreSQL', 'MySQL'],
      ['클라우드 운영', 0, 'AWS', 'Kubernetes', 'Terraform'],
    ],
    nice: [['Kotlin 또는 Go', 0, 'Kotlin', 'Go']],
  },
  '프로덕트 디자이너': {
    must: [
      ['제품 디자인 3년 이상', 3],
      ['Figma', 0, 'Figma'],
      ['프로토타이핑', 0, '프로토타이핑'],
    ],
    nice: [
      ['디자인 시스템', 0, '디자인 시스템'],
      ['사용자 리서치', 0, '사용자 리서치'],
    ],
  },
  '프로덕트 매니저': {
    must: [
      ['PM 5년 이상', 5],
      ['지표 설계', 0, '지표 설계'],
      ['로드맵 수립', 0, '로드맵 수립'],
    ],
    nice: [['실험 운영', 0, '실험 운영']],
  },
  '데이터 분석가': {
    must: [
      ['SQL', 0, 'SQL'],
      ['실험 설계', 0, '실험 설계'],
      ['대시보드 구축', 0, '대시보드 구축', 'Tableau'],
    ],
    nice: [['Python', 0, 'Python']],
  },
  'QA 엔지니어': {
    must: [
      ['테스트 설계', 0, '테스트 설계'],
      ['테스트 자동화', 0, '테스트 자동화', 'Playwright'],
      ['CI 운영', 0, 'CI'],
    ],
    nice: [['API 테스트', 0, 'API 테스트']],
  },
}
const seedRequirements = (role: ApplicantRole) => ({
  must: SEED_REQUIREMENTS[role].must.map(([name]) => name),
  nice: SEED_REQUIREMENTS[role].nice.map(([name]) => name),
})

export function createSeedPositions(today = getLocalDateString()): Position[] {
  const positions: Position[] = [
    {
      id: 'position-frontend',
      title: '프론트엔드 개발자',
      role: '프론트엔드 개발자',
      department: '웹플랫폼팀',
      requiredCount: 3,
      deadline: addDays(today, 30),
      status: 'OPEN',
    },
    {
      id: 'position-backend',
      title: '백엔드 개발자',
      role: '백엔드 개발자',
      department: '플랫폼팀',
      requiredCount: 2,
      deadline: addDays(today, 21),
      status: 'OPEN',
    },
    {
      id: 'position-design',
      title: '프로덕트 디자이너',
      role: '프로덕트 디자이너',
      department: '디자인팀',
      requiredCount: 1,
      deadline: addDays(today, 14),
      status: 'OPEN',
    },
    {
      id: 'position-pm',
      title: '프로덕트 매니저',
      role: '프로덕트 매니저',
      department: '제품팀',
      requiredCount: 2,
      deadline: addDays(today, 45),
      status: 'PAUSED',
    },
    {
      id: 'position-data',
      title: '데이터 분석가',
      role: '데이터 분석가',
      department: '데이터팀',
      requiredCount: 1,
      deadline: addDays(today, 10),
      status: 'OPEN',
    },
    {
      id: 'position-qa',
      title: 'QA 엔지니어',
      role: 'QA 엔지니어',
      department: '품질팀',
      requiredCount: 1,
      deadline: addDays(today, -10),
      status: 'CLOSED',
    },
  ]
  return positions.map((position) => ({
    ...position,
    requirements: seedRequirements(position.role),
  }))
}

export const SEED_POSITIONS = createSeedPositions()

// 진행 중인 단계와 끝난 단계의 메모를 따로 둬, 종료된 지원자에게 할 일처럼 읽히는 메모가 붙지 않게 한다.
const SEED_NOTES: Record<ApplicantStage, [string, string]> = {
  DOCUMENT_REVIEW: ['이력서 확인 완료', '경력 기술서 추가로 받음'],
  INTERVIEW: ['1차 면접에서 협업 경험 확인 필요', '이전 직장 퇴사 시기 확인 필요'],
  OFFER: ['희망 연봉 범위 확인함', '이전 직장 퇴사 시기 확인 필요'],
  HIRED: ['처우 조건 합의 완료', '입사일 확정'],
  REJECTED: ['불합격 안내 완료', '결과 안내 메일 발송'],
}

const SEED_REJECTION_REASONS = ['직무 적합도 부족', '면접 평가 미흡', '처우 조건 불일치']

// 직무별 이력서 내용: 현 직장, 기술 묶음, 1년 차 희망 연봉(만 원). 직장과 기술을 따로 돌려 같은 조합이 되풀이되지 않게 한다.
const SEED_PROFILES: Record<
  ApplicantRole,
  { companies: string[]; skills: string[][]; salary: number }
> = {
  '프론트엔드 개발자': {
    companies: ['스튜디오 온', '스튜디오 파도', '픽셀하우스', '토리랩', '스타트라인'],
    skills: [
      ['React', 'TypeScript', '웹 접근성'],
      ['React', 'TypeScript', '성능 최적화'],
      ['React', 'Next.js'],
      ['Vue', 'TypeScript'],
      ['React', 'TypeScript', '디자인 시스템', '웹 접근성'],
    ],
    salary: 3600,
  },
  '백엔드 개발자': {
    companies: ['모아랩', '서버룸', '코어시스템', '데브옵스코', '노드팀'],
    skills: [
      ['Kotlin', 'PostgreSQL', 'AWS'],
      ['Node.js', 'MySQL', 'AWS'],
      ['Java', 'MySQL'],
      ['Go', 'Kubernetes', 'PostgreSQL'],
      ['Python', 'Terraform', 'PostgreSQL'],
    ],
    salary: 3800,
  },
  '프로덕트 디자이너': {
    companies: ['웨이브스튜디오', '폼스튜디오', '브리지', '오브젝트', '레이어드'],
    skills: [
      ['Figma', '프로토타이핑'],
      ['Figma', '프로토타이핑', '디자인 시스템'],
      ['Figma', '모션 디자인'],
      ['Figma', '프로토타이핑', '사용자 리서치'],
    ],
    salary: 3400,
  },
  '프로덕트 매니저': {
    companies: ['다음연구소', '그린보드', '프로덕트랩', '모먼트', '웨이포인트'],
    skills: [
      ['로드맵 수립', '지표 설계'],
      ['로드맵 수립', '지표 설계', '실험 운영'],
      ['지표 설계', '사용자 인터뷰'],
    ],
    salary: 4000,
  },
  '데이터 분석가': {
    companies: ['데이터온', '소일데이터', '인사이트랩', '로그웍스', '메트릭랩'],
    skills: [
      ['SQL', 'Python', '실험 설계'],
      ['SQL', '실험 설계', '대시보드 구축'],
      ['SQL', 'Tableau'],
    ],
    salary: 3600,
  },
  'QA 엔지니어': {
    companies: ['큐랩', '네모랩', '테스트웍스', '버그헌트', '세이프런'],
    skills: [
      ['Playwright', '테스트 설계', 'CI'],
      ['테스트 설계', 'Jira'],
      ['API 테스트', 'Postman'],
      ['테스트 자동화', 'CI'],
    ],
    salary: 3400,
  },
}

// 헤드헌터 경로는 경력 5년 이상에게만 붙인다.
const SEED_SOURCES = [
  '직접 지원',
  '채용 플랫폼',
  '직원 추천',
  '직접 지원',
  '채용 플랫폼',
  '헤드헌터',
  '직접 지원',
]

/**
 * 시드 평가의 요건별 판정. 이력서에 적힌 것과 어긋나지 않는다: 경력 연수가 모자라면 미충족, 기술이 이력서에 없으면 미확인.
 * 면접 평가는 미확인으로 남은 필수 요건을 확인한다. 면접 불합격은 그중 마지막 요건을 확인하지 못한 것이다.
 */
function seedJudgements(
  role: ApplicantRole,
  years: number,
  skills: string[],
  type: EvaluationType,
  failed: boolean,
): RequirementJudgement[] {
  const { must, nice } = SEED_REQUIREMENTS[role]
  const judge = ([requirement, needed, ...names]: SeedRequirement): RequirementJudgement => {
    if (years < needed) return { requirement, verdict: 'UNMET', note: `경력 ${years}년` }
    const skill = names.find((name) => skills.includes(name))
    if (names.length && !skill) return { requirement, verdict: 'UNKNOWN' }
    return { requirement, verdict: 'MET', note: needed ? `경력 ${years}년` : `이력서 · ${skill}` }
  }
  const judged = must.map(judge)
  if (type === 'INTERVIEW') {
    const open = judged.filter(({ verdict }) => verdict === 'UNKNOWN')
    for (const item of open)
      Object.assign(
        item,
        failed && item === open.at(-1)
          ? { verdict: 'UNMET', note: '실무 경험 확인 안 됨' }
          : { verdict: 'MET', note: '면접 확인' },
      )
  }
  return [...judged, ...nice.map(judge)]
}

const STAGE_PATH: ApplicantStage[] = ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER', 'HIRED']

// 30명 한 묶음의 단계 배치를 STAGES 순번으로 적었다(0 서류검토 9명, 1 면접 7명, 2 처우협의 4명,
// 3 최종합격 3명, 4 불합격 7명). 1,000건 모드도 이 순서를 되풀이해 같은 비율이 된다.
const STAGE_CYCLE = [
  0, 1, 2, 3, 4, 0, 1, 4, 0, 1, 2, 0, 4, 1, 0, 3, 4, 0, 1, 2, 0, 4, 1, 0, 4, 2, 1, 3, 0, 4,
].map((order) => STAGES[order].code)

// 면접 단계 7명의 면접일(오늘 기준 일수). null은 일정 미등록, 음수는 이미 치른 면접이다.
const INTERVIEW_DAY_OFFSETS = [0, null, -2, -2, 5, 2, 1]

// 대면 면접 장소. 화상 면접에는 참여 링크가 들어간다.
const SEED_ROOMS = ['본사 3층 회의실 A', '본사 3층 회의실 B', '본사 5층 면접실']

// 보관한 불합격자 다섯 명의 순번. 값은 인재풀 재연락일(오늘 기준 일수)이고, null은 인재풀에 넣지 않고 보관만 한 지원자다.
// 1,000건 모드에서도 이 다섯 명뿐이다.
const SEED_ARCHIVE: Record<number, number | null> = { 4: -1, 7: 22, 29: 39, 12: null, 21: null }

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
    const id = `applicant-${String(number).padStart(3, '0')}`
    const rejectedFrom = index % 3
    // 불합격 평가는 지원자에게 실제로 모자란 요건에서 나온다: 서류에서 떨어진 지원자는 경력 요건에 못 미치고,
    // 서류를 통과한 지원자는 채운다. 시드에서 서류 불합격은 경력 요건이 있는 직무에만 나온다.
    const screenFailed = stage === 'REJECTED' && rejectedFrom === 0
    const passedScreen = stage !== 'DOCUMENT_REVIEW' && !screenFailed
    const neededYears = Math.max(...SEED_REQUIREMENTS[role].must.map(([, years]) => years))
    const experienceYears =
      screenFailed && neededYears
        ? Math.min((index % 10) + 1, neededYears - 1)
        : Math.max((index % 10) + 1, passedScreen && neededYears ? neededYears + (index % 3) : 0)
    // 같은 직무 안에서 몇 번째 지원자인지에 따라 직장과 기술을 고른다.
    const profile = SEED_PROFILES[role]
    const turn = Math.floor(index / APPLICANT_ROLES.length)
    const listed = SEED_SOURCES[index % SEED_SOURCES.length]
    const source = listed === '헤드헌터' && experienceYears < 5 ? '채용 플랫폼' : listed
    const resumeSkills = profile.skills[(turn + index) % profile.skills.length]
    // 면접에서 떨어진 지원자의 이력서에는 필수 요건 하나의 기술이 없다. 다 있으면 마지막 요건의 기술을 뺀다.
    const skillMusts = SEED_REQUIREMENTS[role].must
      .map(([, , ...names]) => names)
      .filter((names) => names.length)
    const skills =
      stage === 'REJECTED' &&
      rejectedFrom === 1 &&
      skillMusts.every((names) => names.some((name) => resumeSkills.includes(name)))
        ? resumeSkills.filter((name) => !skillMusts.at(-1)?.includes(name))
        : resumeSkills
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
        label: `지원 · ${source}`,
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
          location:
            index % 2 === 0
              ? `https://example.com/meet/${id}`
              : SEED_ROOMS[index % SEED_ROOMS.length],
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
    const desiredSalary = profile.salary + (experienceYears - 1) * 600
    const availableFrom = addDays(today, 14 + ((index * 5) % 6) * 7)
    // 처우협의 지원자의 오퍼는 번갈아 작성 중과 제안 완료다. 작성 중이면 지원자의 기한이 제안할 날이고, 제안 완료면 회신 기한이다.
    // 최종합격 지원자는 오퍼를 수락했고, 입사 가능 시기 이후로 입사 예정일이 잡혀 있다.
    const offered = stage === 'OFFER' || stage === 'HIRED'
    const sent = stage === 'HIRED' || ordinal % 2 === 1
    const proposedAt = offered && sent ? addDays(enteredAt[path.indexOf('OFFER')], 1) : due
    const offer = offered
      ? {
          conditions:
            `연봉 ${(desiredSalary - (ordinal % 3) * 100).toLocaleString('ko-KR')}만 원` +
            (ordinal % 2 === 1 ? ' · 사이닝 보너스 300만 원' : ''),
          proposedAt,
          responseDueDate: stage === 'OFFER' && sent ? due : addDays(proposedAt, 7),
          status:
            stage === 'HIRED'
              ? ('ACCEPTED' as const)
              : sent
                ? ('SENT' as const)
                : ('DRAFT' as const),
          reason: '',
        }
      : undefined
    const employment =
      stage === 'HIRED'
        ? { plannedStartDate: addDays(availableFrom, ordinal * 7), actualStartDate: '' }
        : undefined
    const evaluations = path.flatMap((pathStage, step) => {
      const type = STAGE_EVALUATION_TYPES[pathStage]
      if (!type) return []
      // 지나온 단계의 평가는 다음 단계로 넘어간 날에, 현재 단계에서 끝낸 평가는 어제 제출됐다.
      const leftAt = enteredAt[step + 1]
      const submittedAt = leftAt ?? (evaluated ? addDays(today, -1) : undefined)
      const judgements = seedJudgements(
        role,
        experienceYears,
        skills,
        type,
        path[step + 1] === 'REJECTED',
      )
      // 지나온 단계는 다음 단계로 갔으면 합격, 거기서 떨어졌으면 불합격이다. 현재 단계에서 끝낸 평가는 필수 요건이 모두 미충족이 아니어야 합격이다.
      const mustCount = SEED_REQUIREMENTS[role].must.length
      const unmet = judgements.slice(0, mustCount).some(({ verdict }) => verdict === 'UNMET')
      return [
        {
          id: `evaluation-${number}-${type.toLowerCase()}`,
          type,
          status: submittedAt ? ('SUBMITTED' as const) : ('PENDING' as const),
          dueDate: submittedAt ?? due,
          reviewer: type === 'INTERVIEW' ? interviewer : owner,
          ...(submittedAt
            ? { judgements, result: unmet ? ('FAIL' as const) : ('PASS' as const), submittedAt }
            : {}),
          ...(leftAt ? { active: false } : {}),
        },
      ]
    })

    return {
      id,
      name: seedName(index),
      role,
      appliedAt: `${appliedDay}T09:00:00.000Z`,
      stage,
      email: `applicant${number}@example.com`,
      phone: `010-${String(1000 + (index % 9000)).padStart(4, '0')}-${String(1000 + ((index * 7) % 9000)).padStart(4, '0')}`,
      experienceYears,
      skills,
      currentCompany: profile.companies[turn % profile.companies.length],
      desiredSalary,
      availableFrom,
      source,
      resumeUrl: `https://example.com/resumes/${id}.pdf`,
      ...(role === '프론트엔드 개발자' || role === '프로덕트 디자이너'
        ? { portfolioUrl: `https://example.com/portfolios/${id}` }
        : {}),
      note: '',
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
      offer,
      employment,
      // 메모 두 건은 지금 단계에 들어온 날 남긴 것이다.
      notes: SEED_NOTES[stage].map((text, order) => ({
        id: `note-${number}-${order + 1}`,
        author: owner,
        createdAt: timeline[timeline.length - 1].at,
        text,
      })),
      rejectionReason: timeline.at(-1)?.rejectionReason,
      timeline,
      // 보관한 날은 불합격 처리한 날이다. 보관은 이력에 따로 남기지 않는다.
      ...(index in SEED_ARCHIVE ? { archivedAt: timeline.at(-1)!.at } : {}),
      ...(typeof SEED_ARCHIVE[index] === 'number'
        ? { talentPool: true, reconnectDate: addDays(today, SEED_ARCHIVE[index]) }
        : {}),
    }
  })
}
