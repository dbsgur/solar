# diary-server

일기를 시 / 랩 / 음성 / 이미지로 바꿔주는 OpenAI 기반 예제 API 서버. (solar SERVER 템플릿으로 생성)

## 🛠 Set-up

```shell
yarn install
cp apps/diary-server/.env.example apps/diary-server/.env   # OPENAI_API_KEY 입력
```

## 🚀 Scripts

```shell
yarn workspace diary-server start:dev
yarn workspace diary-server build && yarn workspace diary-server start
```

## 🔌 Endpoints

| Method | Path            | Body                                 | Response                                        |
| ------ | --------------- | ------------------------------------ | ----------------------------------------------- |
| GET    | `/health`       | -                                    | `{ data: { status, uptime, version, commit } }` |
| POST   | `/diary/chat`   | `{ diary, style?: "poem" \| "rap" }` | `{ data: string }`                              |
| POST   | `/diary/speech` | `{ diary }`                          | `audio/mpeg`                                    |
| POST   | `/diary/images` | `{ diary }`                          | `{ data: string[] }`                            |

`OPENAI_API_KEY`가 없으면 OpenAI 엔드포인트는 `503`을 반환합니다. OpenAI 호출은 유료이므로 `RATE_LIMIT_PER_MINUTE`(기본 30)으로 제한됩니다.
