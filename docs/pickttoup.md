# 픽또업 정적 앱 통합

픽또업의 비공개 소스는 `Ratenne/pickttoup`에서 관리한다. 이 저장소는 검증된 웹 배포 결과만 `/pickttoup/`에 결합한다. 기존 Cloudflare Pages Git 연동과 `npm run build` → `dist/` 방식을 사용한다.

로컬에서 픽또업의 `npm run build:web`, `node scripts/web_artifact.mjs`를 실행하고 Ravirgo에서 `npm run integrate:pickttoup -- ../lottoLab/dist-web --local`, `npm run build`, `npm run preview`를 실행한다. 데이터 URL이 없는 로컬용 artifact는 Cloudflare production 빌드에서 거부된다. 로컬로 조립한 파일은 gitignore에 포함된다.

운영 준비 시 Pickttoup main에서 `VITE_RELEASE_BASE_URL`을 실제 공통 데이터 HTTPS 주소로 설정하여 web artifact workflow를 성공시킨다. Ravirgo Actions Secret `PICKTTOUP_ACTIONS_TOKEN`에는 Pickttoup 저장소에 대한 Actions Read 전용 fine-grained token을 지정한다. 두 작업 브랜치가 검토되어 main에 반영된 후 `Integrate Pickttoup web artifact`를 수동 실행한다. 이후 매시간 성공한 main artifact를 확인하며, 새로운 SHA일 때만 파일 해시 검증과 Astro 빌드를 수행하고 정적 산출물을 main에 커밋한다. 기존 자동 배포가 이를 발행한다. 최초에는 artifact가 없으면 빌드가 실패해 운영 링크가 비어 있는 배포를 차단한다. 이 과정에서 토큰, 소스 및 .ait는 포함되지 않는다.

`public/_headers`의 생성 블록은 `/pickttoup/*`에 한정되며 실제 데이터 origin의 connect-src와 버전 자산 캐시 헤더를 설정한다. 기존 경로 헤더와 DNS 설정을 변경하지 않는다. 실패 시 검증 전에는 커밋하지 않으며 Cloudflare 이전 정상 배포를 복원하거나 정적 앱 커밋을 revert할 수 있다.

2026-12-28 KST 운영 데이터 Pages `https://pickttoup-data.pages.dev/`를 연결한 최초 검증 웹 산출물을 이 저장소에 결합했다. `build-info.json`에는 private 소스 commit 및 정적 파일 해시를 기록한다. 최초 본은 로컬 검증 빌드이며 이후 정상 main CI artifact가 확인되면 자동화가 갱신한다. `PICKTTOUP_ACTIONS_TOKEN`을 등록했다. Pickttoup 한 저장소의 Actions 및 필수 Metadata 읽기 권한만 설정했으며, 2027-12-28 이전 갱신한다.

최초 자동 통합 [실행 기록](https://github.com/Ratenne/ravirgo/actions/runs/52188722205)이 성공했고, 자동 커밋 `0f96f46`의 운영 산출물을 확인했다.
