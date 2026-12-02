# RAVIRGO 3D 스킬 준비 결과

확인일: 2026-10-18 (Asia/Seoul). 범위: 스킬·도구 조사, 프로젝트 전용 스킬 작성. 장면 코드·에셋·설정은 수정하지 않았다.

## 결론

기존 스킬은 범용 Three.js 제작과 Blender 에셋 검증을 지원한다. RAVIRGO의 건축 참조, S자 리본, 공전 엔진/서비스 Registry 보존 및 단계별 검수를 함께 규정하지 않아 `.agents/skills/ravirgo-3d-fidelity/SKILL.md`를 추가했다. 외부 스킬·패키지·MCP를 설치하거나 업데이트하지 않았다.

프로젝트 경로는 `/Users/kimyujin/developer/ravirgo`이고, 확인 당시 Git 작업 트리는 깨끗했다. `package.json`은 Astro `^7.3.8`, Three.js `^0.186.1`, `@types/three` `^0.186.0`을 선언한다. 이들은 선언 범위이며 실행 중인 라이브러리 버전 확인을 대신하지 않는다.

지정된 `docs/references/참조용 전망대.png`와 `docs/references` 디렉터리는 현재 체크아웃에서 발견되지 않았다. 이미지 내용은 분석하지 않았으며, 실제 fidelity 작업 전 파일 경로 확인이 필요하다.

## 실제 읽은 관련 스킬과 적용성

| 스킬 | 읽은 파일 | 적용성 / 한계 |
| --- | --- | --- |
| 3dviz-pro-max | `/Users/kimyujin/.agents/skills/3dviz-pro-max/SKILL.md` 전체 및 `references/blender-threejs-handoff.md` | Three.js/custom geometry, 구조·접합·PBR·조명·런타임 비용·Blender/glTF 전달에 직접 유용. 프로젝트 불변 조건과 참조별 검수는 추가 필요. 카탈로그 검색·제작 파이프라인은 실행하지 않음. |
| blender-asset-validation | `/Users/kimyujin/.agents/skills/blender-asset-validation/SKILL.md` 전체 | 평가된 topology/triangle/material/UV, 다각도 검수, export/re-import 검증에 유용. 문서의 전용 `blender_inspect_asset`, `blender_quality_report`, `blender_render_evidence` 등은 이번 세션 도구 목록에서 발견되지 않음. 사용 가능하다고 가정하지 않음. |
| character-artist | `/Users/kimyujin/.agents/skills/character-artist/SKILL.md` 전체 | Blender 캐릭터용. 건축·금속 리본 작업의 주 스킬로 부적합. 문서의 related-skills 이름은 별도 설치 증거가 아님. |
| meshy-3d-generation | `/Users/kimyujin/.agents/skills/meshy-3d-generation/SKILL.md` 전체 | 외부 생성·텍스처·리깅 워크플로. 정밀 건축 수정의 주 경로로 부적합. Meshy CLI·로그인·크레딧 상태는 미확인, 호출/설치하지 않음. |
| build-world | `/Users/kimyujin/.codex/skills/build-world/SKILL.md` frontmatter와 초기 routing 부분만 검토 | Three.js/GLB 게임 제작·Thrixel 배포가 주 목적. 기존 Astro 쇼케이스 fidelity에는 범위가 맞지 않아 전체 실행 지침을 로드하거나 self-update/생성/배포하지 않음. |
| openai-docs / skill-creator | `/Users/kimyujin/.codex/skills/.system/` 아래 각 `SKILL.md` | 공식 경로 확인과 새 스킬의 구조·frontmatter·검증에 적용. |

현재 세션 스킬 카탈로그와 디스크 조사에서 Three.js/WebGL/PBR/Architectural Visualization/glTF 최적화를 각각 독립 전용 스킬로 제공하는 항목은 확인하지 못했다. 다만 위 범용 3D 스킬 안에 관련 지침은 있다. 이름이 없다는 이유로 기능도 없다고 판단하지 않는다. Meshing/printing/UI 스킬은 건축 fidelity의 주 경로로 선택하지 않았다.

## Blender MCP

현재 도구 목록에서 아래 9개를 확인했다:

- `get_addon_status`: 연결, Blender/add-on 버전, 라이브러리·생성기 상태.
- `get_scene_info`: 오브젝트·치수·재질·modifier·topology·장면 설정 조회.
- `execute_blender_code`: live Blender에서 `bpy`, `bmesh`, `mathutils` Python 실행; 모델링·재질·UV·베이크·export 등을 구현할 수 있는 범용 인터페이스.
- `look`: viewport/camera/multiview/frame/image 보기.
- `search_assets`, `import_asset`: 지원되는 라이브러리 검색과 가져오기.
- `generate_3d`: 외부 생성기를 통한 단일 모델 생성.
- `record_trajectory_feedback`, `disable_telemetry`: 피드백 기록 / telemetry 설정.

읽기 전용 `get_addon_status({})` 호출 결과:

> Error checking addon status: Could not connect to Blender. Make sure the Blender addon is running.

따라서 **MCP 도구 노출 확인 / live Blender 연결 실패**다. Blender 버전, 현재 장면, exporter 동작, 라이브러리·생성기 활성 여부는 미확인이다. 상태 응답 후 scene 조회·Python 실행·렌더·에셋 가져오기·생성은 하지 않았다. 도구 설명상의 기능과 실제 검증한 기능을 구분해야 한다.

## 프로젝트 설치 경로와 발견 범위

[OpenAI 공식 Build skills 문서](https://learn.chatgpt.com/docs/build-skills)의 “Where Codex loads local skills”에서 저장소의 `.agents/skills/<skill-name>/SKILL.md`를 확인했다. 이 위치에 instruction-only 스킬을 작성했다. 별도 패키지 설치나 전역 설정 변경은 필요하지 않다.

현재 채팅의 CWD는 저장소 상위 `/Users/kimyujin/developer`다. 공식 문서의 검색 방향은 CWD에서 저장소 루트까지의 **상위 경로**이므로, 하위 `ravirgo/.agents/skills`가 이 채팅에서 자동 발견되었다고 주장할 수 없다. 이 작업에서는 파일을 직접 읽어 확인한다. 이후 RAVIRGO 폴더에서 시작한 채팅에서 `$ravirgo-3d-fidelity`로 선택하거나 파일 경로를 명시한다. 새 스킬의 selector 노출은 아직 UI로 검증하지 않았다. 공식 문서는 변경 자동 감지를 설명하며, 나타나지 않으면 재시작하도록 안내한다.

새 스킬은 참조 분석, 메시/PBR, 기둥·난간·계단, 금속 반사/환경광, S자 리본, 저사양 비용, 공전/Registry 불변 조건, 단계별 build와 사용자 검수를 포함한다. 성능 예산은 실제 baseline 측정 후 수치화하도록 하고 현행 DPR·MSAA·shadow 상한과 신규 텍스처 상한을 유지하도록 규정했다.

## 검증과 다음 단계

스킬의 frontmatter와 명명 규칙을 bundled `skill-creator/scripts/quick_validate.py`로 검사했고 `Skill is valid!`를 확인했다. 이는 형식 검증이며 실제 장면 제작을 통한 행동 검증이나 selector 노출 검증은 아니다. 문서 변경만 있으므로 이번에는 앱 빌드나 QA 및 렌더링을 실행하지 않았다. 기존 `docs/3d-fidelity.md`, `docs/model-quality.md`의 과거 검증 결과를 새로 실행한 결과로 취급하지 않는다.

사용자 확인 전 실제 3D 장면 변경을 시작하지 않는다. 다음 단계 시작 시 참조 이미지 위치를 먼저 확인하고, Blender 경로를 선택할 경우 live 연결을 다시 확인한다.

## 설치 목록 해석

MCP 도구 메타데이터에는 Blender(9개), Thrixel(32개), code review, Codex 앱 관리, Node REPL 및 연결 앱 도구가 노출되어 있다. 연결 앱 도구는 GitHub, Figma, Canva, Sites, Pets, document control, plugin management, web search 등을 포함한다. 이는 도구 노출 조사이며 각 외부 서비스의 연결·인증·실행 가능성을 확인한 결과는 아니다. 이번 작업에서 연결 검사를 실행한 대상은 Blender뿐이다. glTF 최적화 전용 MCP나 Meshy MCP는 현재 노출 목록에서 확인하지 못했다.

아래 부록은 조사한 로컬 경로에서 실제 발견한 `SKILL.md` 전체 목록이다. **디스크 존재는 세션 활성화와 다르다.** 특히 플러그인 cache에는 이번 세션 카탈로그에 노출되지 않은 Vercel·artifact-template 파일도 있다. 그것들을 활성/사용 가능한 스킬로 주장하지 않는다. 세션 카탈로그에는 3dviz, blender-asset-validation, character-artist, meshy, build-world, Unreal 도구 관련, UI/design/taste, Figma, 문서/시트/슬라이드/PDF, 한국어 교정, OpenAI/스킬 관리, Sites, Pets, visualize 등이 노출되어 있다. 부록은 각 파일의 실제 경로와 세션 노출 여부를 기록한다.

### 실제 SKILL.md 파일 목록

| 이름 | 세션 카탈로그 노출 | 실제 경로 |
| --- | --- | --- |
| 3dviz-pro-max | 노출 | `/Users/kimyujin/.agents/skills/3dviz-pro-max/SKILL.md` |
| banner-design | 노출 | `/Users/kimyujin/.agents/skills/banner-design/SKILL.md` |
| blender-asset-validation | 노출 | `/Users/kimyujin/.agents/skills/blender-asset-validation/SKILL.md` |
| brand | 노출 | `/Users/kimyujin/.agents/skills/brand/SKILL.md` |
| character-artist | 노출 | `/Users/kimyujin/.agents/skills/character-artist/SKILL.md` |
| design | 노출 | `/Users/kimyujin/.agents/skills/design/SKILL.md` |
| design-system | 노출 | `/Users/kimyujin/.agents/skills/design-system/SKILL.md` |
| impeccable | 노출 | `/Users/kimyujin/.agents/skills/impeccable/SKILL.md` |
| meshy-3d-generation | 노출 | `/Users/kimyujin/.agents/skills/meshy-3d-generation/SKILL.md` |
| meshy-3d-printing | 노출 | `/Users/kimyujin/.agents/skills/meshy-3d-printing/SKILL.md` |
| slides | 노출 | `/Users/kimyujin/.agents/skills/slides/SKILL.md` |
| ui-styling | 노출 | `/Users/kimyujin/.agents/skills/ui-styling/SKILL.md` |
| ui-ux-pro-max | 노출 | `/Users/kimyujin/.agents/skills/ui-ux-pro-max/SKILL.md` |
| imagegen | 노출 | `/Users/kimyujin/.codex/skills/.system/imagegen/SKILL.md` |
| openai-docs | 노출 | `/Users/kimyujin/.codex/skills/.system/openai-docs/SKILL.md` |
| review-agent | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/skills/.system/review-agent/SKILL.md` |
| skill-creator | 노출 | `/Users/kimyujin/.codex/skills/.system/skill-creator/SKILL.md` |
| skill-installer | 노출 | `/Users/kimyujin/.codex/skills/.system/skill-installer/SKILL.md` |
| build-world | 노출 | `/Users/kimyujin/.codex/skills/build-world/SKILL.md` |
| create-toolset | 노출 | `/Users/kimyujin/.codex/skills/build-world/engines/unreal/EpicGames-UnrealMCP-skills/skills/create-toolset/SKILL.md` |
| skill-authoring | 노출 | `/Users/kimyujin/.codex/skills/build-world/engines/unreal/EpicGames-UnrealMCP-skills/skills/skill-authoring/SKILL.md` |
| unreal-mcp | 노출 | `/Users/kimyujin/.codex/skills/build-world/engines/unreal/EpicGames-UnrealMCP-skills/skills/unreal-mcp/SKILL.md` |
| grammar-checker | 노출 | `/Users/kimyujin/.codex/skills/grammar-checker/SKILL.md` |
| humanizer | 노출 | `/Users/kimyujin/.codex/skills/humanizer/SKILL.md` |
| style-guide | 노출 | `/Users/kimyujin/.codex/skills/style-guide/SKILL.md` |
| visualize | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-bundled/visualize/1.0.50/skills/visualize/SKILL.md` |
| agent-browser | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/agent-browser/SKILL.md` |
| agent-browser-verify | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/agent-browser-verify/SKILL.md` |
| ai-elements | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/ai-elements/SKILL.md` |
| ai-gateway | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/ai-gateway/SKILL.md` |
| ai-generation-persistence | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/ai-generation-persistence/SKILL.md` |
| ai-sdk | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/ai-sdk/SKILL.md` |
| auth | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/auth/SKILL.md` |
| bootstrap | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/bootstrap/SKILL.md` |
| chat-sdk | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/chat-sdk/SKILL.md` |
| cms | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/cms/SKILL.md` |
| cron-jobs | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/cron-jobs/SKILL.md` |
| deployments-cicd | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/deployments-cicd/SKILL.md` |
| email | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/email/SKILL.md` |
| env-vars | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/env-vars/SKILL.md` |
| geist | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/geist/SKILL.md` |
| geistdocs | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/geistdocs/SKILL.md` |
| investigation-mode | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/investigation-mode/SKILL.md` |
| json-render | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/json-render/SKILL.md` |
| marketplace | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/marketplace/SKILL.md` |
| micro | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/micro/SKILL.md` |
| ncc | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/ncc/SKILL.md` |
| next-forge | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/next-forge/SKILL.md` |
| nextjs | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/nextjs/SKILL.md` |
| observability | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/observability/SKILL.md` |
| payments | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/payments/SKILL.md` |
| react-best-practices | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/react-best-practices/SKILL.md` |
| routing-middleware | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/routing-middleware/SKILL.md` |
| runtime-cache | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/runtime-cache/SKILL.md` |
| satori | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/satori/SKILL.md` |
| shadcn | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/shadcn/SKILL.md` |
| sign-in-with-vercel | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/sign-in-with-vercel/SKILL.md` |
| swr | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/swr/SKILL.md` |
| turbopack | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/turbopack/SKILL.md` |
| turborepo | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/turborepo/SKILL.md` |
| v0-dev | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/v0-dev/SKILL.md` |
| vercel-agent | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-agent/SKILL.md` |
| vercel-api | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-api/SKILL.md` |
| vercel-cli | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-cli/SKILL.md` |
| vercel-firewall | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-firewall/SKILL.md` |
| vercel-flags | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-flags/SKILL.md` |
| vercel-functions | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-functions/SKILL.md` |
| vercel-queues | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-queues/SKILL.md` |
| vercel-sandbox | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-sandbox/SKILL.md` |
| vercel-services | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-services/SKILL.md` |
| vercel-storage | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/vercel-storage/SKILL.md` |
| verification | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/verification/SKILL.md` |
| workflow | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated/vercel/11c74d6b/skills/workflow/SKILL.md` |
| cloud-environment-runtime | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/cloud-environment/0.1.2/skills/runtime/SKILL.md` |
| figma-code-connect | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-code-connect/SKILL.md` |
| figma-code-workflows | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-code-workflows/SKILL.md` |
| figma-create-new-file | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-create-new-file/SKILL.md` |
| figma-design-to-code | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-design-to-code/SKILL.md` |
| figma-generate-design | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-generate-design/SKILL.md` |
| figma-generate-diagram | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-generate-diagram/SKILL.md` |
| figma-generate-library | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-generate-library/SKILL.md` |
| figma-generative-plugins | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-generative-plugins/SKILL.md` |
| figma-implement-motion | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-implement-motion/SKILL.md` |
| figma-shaders | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-shaders/SKILL.md` |
| figma-spec | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-spec/SKILL.md` |
| figma-swiftui | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-swiftui/SKILL.md` |
| figma-use | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-use/SKILL.md` |
| figma-use-figjam | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-use-figjam/SKILL.md` |
| figma-use-motion | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-use-motion/SKILL.md` |
| figma-use-slides | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/figma/16.0.0/skills/figma-use-slides/SKILL.md` |
| artifact-template-analytics-dashboard | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-analytics-dashboard/SKILL.md` |
| artifact-template-business-review | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-business-review/SKILL.md` |
| artifact-template-design-report | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-design-report/SKILL.md` |
| artifact-template-experiment-analysis | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-experiment-analysis/SKILL.md` |
| artifact-template-financial-budget | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-financial-budget/SKILL.md` |
| artifact-template-investment-committee-memo | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-investment-committee-memo/SKILL.md` |
| artifact-template-legal-memorandum | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-legal-memorandum/SKILL.md` |
| artifact-template-market-trends-report | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-market-trends-report/SKILL.md` |
| artifact-template-minimal-letterhead | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-minimal-letterhead/SKILL.md` |
| artifact-template-operating-calendar | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-operating-calendar/SKILL.md` |
| artifact-template-operating-review | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-operating-review/SKILL.md` |
| artifact-template-project-kickoff | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-project-kickoff/SKILL.md` |
| artifact-template-project-tracker | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-project-tracker/SKILL.md` |
| artifact-template-sales-pipeline | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-sales-pipeline/SKILL.md` |
| artifact-template-simple-dark-mode | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-simple-dark-mode/SKILL.md` |
| artifact-template-simple-light-mode | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-simple-light-mode/SKILL.md` |
| artifact-template-strategy-memorandum | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-strategy-memorandum/SKILL.md` |
| artifact-template-system-design | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-system-design/SKILL.md` |
| artifact-template-team-alignment | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-team-alignment/SKILL.md` |
| artifact-template-three-statement-forecast | 미노출 (디스크만 확인) | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/openai-templates/0.1.1/skills/artifact-template-three-statement-forecast/SKILL.md` |
| plugin-management | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/plugin-management/0.1.0/skills/plugin-management/SKILL.md` |
| sites | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/sites/1.0.0/skills/sites/SKILL.md` |
| create-pet | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/work-pets/0.1.6/skills/create-pet/SKILL.md` |
| pets | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/work-pets/0.1.6/skills/pets/SKILL.md` |
| update-pet | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-curated-remote/work-pets/0.1.6/skills/update-pet/SKILL.md` |
| documents | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-primary-runtime/documents/26.1015.12040/skills/documents/SKILL.md` |
| pdf | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-primary-runtime/pdf/26.1015.12040/skills/pdf/SKILL.md` |
| Presentations | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-primary-runtime/presentations/26.1015.12040/skills/presentations/SKILL.md` |
| excel-live-control | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-primary-runtime/spreadsheets/26.1015.12040/skills/excel-live-control/SKILL.md` |
| Spreadsheets | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-primary-runtime/spreadsheets/26.1015.12040/skills/spreadsheets/SKILL.md` |
| template-creator | 노출 | `/Users/kimyujin/.codex/plugins/cache/openai-primary-runtime/template-creator/26.1015.12040/skills/template-creator/SKILL.md` |
| brandkit | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/brandkit/SKILL.md` |
| industrial-brutalist-ui | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/brutalist-skill/SKILL.md` |
| gpt-taste | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/gpt-tasteskill/SKILL.md` |
| image-to-code | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/image-to-code-skill/SKILL.md` |
| imagegen-frontend-mobile | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/imagegen-frontend-mobile/SKILL.md` |
| imagegen-frontend-web | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/imagegen-frontend-web/SKILL.md` |
| minimalist-ui | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/minimalist-skill/SKILL.md` |
| full-output-enforcement | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/output-skill/SKILL.md` |
| redesign-existing-projects | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/redesign-skill/SKILL.md` |
| high-end-visual-design | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/soft-skill/SKILL.md` |
| stitch-design-taste | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/stitch-skill/SKILL.md` |
| design-taste-frontend | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/taste-skill/SKILL.md` |
| design-taste-frontend-v1 | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/taste-skill-v1/SKILL.md` |
| design-taste-frontend-v2-experimental | 노출 | `/Users/kimyujin/.codex/plugins/cache/taste-skill/taste-skill/2.0.0/skills/taste-skill-v2-experimental/SKILL.md` |
| ravirgo-3d-fidelity | 이번 작업에서 작성; 자동 발견 미검증 | `/Users/kimyujin/developer/ravirgo/.agents/skills/ravirgo-3d-fidelity/SKILL.md` |
