# 비공개 서버 열기와 운영

서버 구조와 규칙은 [계획서](./15-private-server-plan.md)에 있다. 이 문서는 실제로 여는 순서와 운영 방법이다.

```
브라우저 → Cloudflare Worker (화면 파일, /api·/plaza 전달) → Render (게임 서버) → Neon (DB)
```

## 1. 처음 여는 순서

가입과 비밀값 입력은 소유자가 직접 한다. 세 곳 모두 무료이고 결제 카드를 등록하지 않는다. **DB 주소와 비밀값은 채팅, 커밋, 스크린샷에 남기지 않는다.**

### ① Cloudflare: 접속 주소 정하기

1. [Cloudflare](https://dash.cloudflare.com/sign-up)에 가입한다.
2. Workers & Pages를 열고 `workers.dev` 하위 주소를 정한다. 예를 들어 `sunset`으로 정하면 게임 주소는 `https://play.sunset.workers.dev`다.
3. 저장소 폴더에서 아래 명령을 실행하고, 열린 브라우저에서 허용을 누른다.

```powershell
npm run worker -- login
```

### ② Neon: DB 만들기

1. [Neon](https://console.neon.tech/signup)에 가입한다.
2. 새 프로젝트를 만든다. Postgres 버전은 **17**, 지역은 **AWS Asia Pacific (Singapore)**.
3. Connect를 누르고 **Connection pooling을 끈 뒤** 주소를 복사한다. `postgresql://`로 시작하고 `-pooler`가 들어 있지 않아야 한다.

### ③ Render: 게임 서버 만들기

1. [Render](https://dashboard.render.com/register)에 GitHub로 가입한다.
2. New → Blueprint에서 이 저장소를 고른다. 설정은 `render.yaml`에서 자동으로 읽는다.
3. 물어보는 값 두 개를 넣고 만든다.
   - `DATABASE_URL`: ②에서 복사한 주소
   - `PUBLIC_ORIGIN`: ①에서 정한 게임 주소
4. Blueprint의 Settings에서 **Auto Sync를 끈다.** 켜 두면 `render.yaml`을 고쳐 푸시할 때 서버가 먼저 바뀔 수 있다.
5. 만들어진 서비스의 Environment에서 `PROXY_SECRET` 값을 복사한다. 아래 명령을 실행하고 물어보면 붙여 넣는다. Worker를 새로 만들지 물으면 `y`를 누른다.

```powershell
npm run worker -- secret put PROXY_SECRET
```

### ④ 이 컴퓨터에 운영 설정 저장

아래 명령으로 파일을 열어 값 네 개를 채운다. 저장소 밖에 있어 커밋되지 않는다.

```powershell
notepad "$HOME\.moratorium\production.env"
```

```
DATABASE_URL=②의 주소
PUBLIC_ORIGIN=①의 게임 주소
BACKEND_ORIGIN=Render 서비스 주소 (https://….onrender.com)
RENDER_DEPLOY_HOOK=Render 서비스 Settings의 Deploy Hook 주소
```

### ⑤ 배포와 초대

```powershell
npm run deploy:private
```

```powershell
npm run admin:private -- invite 5
```

초대 코드는 14일 동안 한 번씩 쓸 수 있다.

## 2. 새 버전 올리기

`main`에 푸시해도 비공개 서버는 바뀌지 않는다. 놀고 있는 사람이 끊기지 않게 `npm run deploy:private`로 따로 올린다. 이 명령은 다음을 순서대로 하고, 하나라도 실패하면 멈춘다.

1. 푸시된 `main` 커밋인지 확인하고 테스트를 돌린다.
2. 서버를 올리고 새 버전이 켜질 때까지 기다린다.
3. 화면을 올리고 실제 주소에서 로그인 보호, 직접 접속 차단을 점검한다.

배포 순간 접속자는 잠깐 끊겼다가 자동으로 다시 연결된다. DB 구조를 바꿀 때는 이전 화면과 이전 서버에서도 동작하는 변경만 한다.

## 3. 운영 명령

| 명령 | 용도 |
|---|---|
| `npm run admin:private -- status` | 계정 수, 남은 초대 코드 |
| `npm run admin:private -- accounts` | 계정 목록 |
| `npm run admin:private -- recovery <이름>` | 복구 코드 재발급 |
| `npm run admin:private -- block <이름>` | 차단. `unblock`으로 해제. 캐릭터를 지운 유저는 이름 대신 `reports`에 나오는 캐릭터 id를 쓴다 |
| `npm run admin:private -- gm add <계정 id>` | GM으로 지정. `gm remove`로 해제. 둘 다 모든 기기를 로그아웃시키고 새 복구 코드를 한 번 보여 준다. GM 계정을 빼앗겼을 때도 `gm remove`를 쓴다([36번 문서](./36-gm-account-plan.md)) |
| `npm run admin:private -- gm list` · `gm log [개수]` | GM 목록 · GM이 한 일 |
| `npm run admin:private -- reports [개수]` | 최근 신고와 신고당한 사람의 채팅 |
| `npm run admin:private -- ranch pause` | 목장 시간을 멈춘다. 배고픔·성장·죽음이 모두 멈춘다. 긴 점검 전에 쓰고, 끝나면 `ranch resume` |

급하게 닫으려면 Render에서 서비스를 Suspend한다. 데이터는 Neon에 남는다.

## 4. 백업

이 저장소는 공개라 백업을 두지 않는다. 별도의 **비공개** 저장소에서 매일 04:17(한국 시각)에 실행하고 7일 보관한다. 시각은 GitHub 사정으로 늦어질 수 있다.

- 백업할 때마다 빈 DB에 실제로 복원해 본 뒤에만 저장한다.
- 파일은 공개 인증서로 암호화한다. 푸는 열쇠는 GitHub에 올리지 않는다. 열쇠를 잃으면 백업을 열 수 없으므로 USB나 비밀번호 관리자에 사본을 둔다.

### 준비

비공개 저장소는 `yr522/moratorium-backup`이다. `deploy/backup`의 파일과 공개 인증서를 두었고, 고칠 때는 양쪽을 함께 바꾼다. DB 주소는 소유자가 아래 명령으로 넣는다. Neon 비밀번호를 바꾸면 다시 넣는다.

```powershell
gh secret set DATABASE_URL --repo yr522/moratorium-backup
```

푸는 열쇠는 `~/.moratorium/backup-key.pem`이다.

### 복원

Docker나 PostgreSQL 17 도구가 있는 컴퓨터의 Git Bash에서 실행한다. 비어 있지 않은 DB에는 복원하지 않는다.

```bash
export DATABASE_URL='새로 만든 빈 DB 주소'
BACKUP_KEY=~/.moratorium/backup-key.pem bash backup.sh restore database.cms
```

복원한 뒤 Render의 `DATABASE_URL`을 새 주소로 바꾼다. 기존 DB는 확인이 끝날 때까지 지우지 않는다.

## 5. 유료로 옮기기

- **정원 바꾸기:** `apps/server/src/private/config.ts`의 `MAX_PLAYERS`를 고치고 배포한다. 가입할 수 있는 계정 수(차단한 계정 제외)와 동시 접속 한도를 함께 정한다. Render의 `MAX_PLAYERS` 환경 변수는 더 이상 읽지 않는다.
- **서버 항상 켜 두기:** Render에서 요금제만 바꾸고 `render.yaml`의 `plan`도 맞춘다. 주소와 데이터는 그대로다.
- **다른 회사로 옮기기:** `Dockerfile`을 그대로 쓴다. 새 서버에 같은 환경 변수를 넣고 `production.env`의 `BACKEND_ORIGIN`을 바꾼다. `scripts/private-deploy.mjs`의 Render 호출 부분은 새 회사 방식으로 고친다. 접속 주소는 바뀌지 않는다.
- **개인 도메인:** Cloudflare에서 Worker에 도메인을 연결하고 `PUBLIC_ORIGIN`을 양쪽에서 바꾼다. 로그인은 주소별이라 모두 복구 코드로 다시 로그인해야 한다.
