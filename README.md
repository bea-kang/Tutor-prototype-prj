# 기획전 한정 수량 타임딜 MVP (튜터 레퍼런스)

교육용 레퍼런스 프로토타입입니다. 가상 브랜드이며 실제 결제는 일어나지 않습니다.

| 경로 | 화면 |
| --- | --- |
| `/admin/` | 운영 백오피스 (타임딜 등록, 운영 규칙 자동 검사, 상태 이력) |
| `/store/?brand=lowendy` | 로웬디(뷰티) 고객 기획전 화면 |
| `/store/?brand=brickro` | 브릭앤로(패션) 고객 기획전 화면 |
| `/` | 두 화면 나란히 보기 |
| `/api/state` | 공유 상태 API (Vercel 함수) |

## 데이터 저장 방식

- Vercel에 배포하고 Upstash Redis를 연결하면 **공유 모드**로 동작합니다. 기획전, 타임딜, 재고와 판매 수량, 상태 이력, 알림 신청 인원, 시뮬레이션 시계를 모든 접속자가 함께 씁니다.
- 장바구니, 내가 누른 알림 신청, 보고 있는 화면은 사람마다 브라우저에 따로 저장됩니다.
- 저장은 서버 버전이 같을 때만 반영되고, 그사이 다른 사람이 바꿨으면 최신 데이터에 다시 적용합니다. 마지막 수량을 두 사람이 동시에 구매하면 한 사람만 구매됩니다.
- 서버 저장소가 없으면(GitHub Pages, 로컬 파일) 이 브라우저에만 저장됩니다. 백오피스 상단에 현재 모드가 표시됩니다.

## Vercel 설정

1. Vercel에서 이 저장소를 Import (Framework Preset: Other, 빌드 설정 없음)
2. Storage에서 Upstash for Redis를 만들어 이 프로젝트에 연결 (`KV_REST_API_URL`, `KV_REST_API_TOKEN` 또는 `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` 자동 등록)
3. 환경 변수가 추가된 뒤 다시 배포

글꼴: Noto Sans KR (SIL Open Font License 1.1, `fonts/OFL.txt`)
