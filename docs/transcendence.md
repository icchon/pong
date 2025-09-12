---
title: transcendence
language_tabs:
  - shell: Shell
  - http: HTTP
  - javascript: JavaScript
  - ruby: Ruby
  - python: Python
  - php: PHP
  - java: Java
  - go: Go
toc_footers: []
includes: []
search: true
code_clipboard: true
highlight_theme: darkula
headingLevel: 2
generator: "@tarslib/widdershins v4.0.30"

---

# transcendence

Base URLs:

# Authentication

# ユーザ管理

## POST Googleログイン

POST /api/transcendence/auth

> Body Parameters

```json
{
  "identifer": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Content-Type|header|string| no |none|
|body|body|object| no |none|
|» identifer|body|string| yes |none|

> Response Examples

> 200 Response

```json
{
  "auth_token": "string",
  "user_id?": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|認証コードが不足している|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|不正な認証コード|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» auth_token|string|true|none||OAuth認証トークン|
|» user_id?|string|true|none||none|

HTTP Status Code **400**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||none|
|» message|string|true|none||none|

HTTP Status Code **401**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||none|
|» message|string|true|none||none|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||none|
|» message|string|true|none||none|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||none|
|» message|string|true|none||none|

## POST ユーザプロフィール作成

POST /api/transcendence/user

OAuth後のプロフィール設定する部分で使用

> Body Parameters

```json
{
  "name": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Authorization|header|string| no |none|
|Content-Type|header|string| no |none|
|body|body|object| no |none|
|» name|body|string| yes |名前|

> Response Examples

> 201 Response

```json
{
  "name": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|201|[Created](https://tools.ietf.org/html/rfc7231#section-6.3.2)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|nameが重複している。
名前制限に引っかかる|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|認証トークンが一致しない|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **201**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» name|string|true|none||名前|

HTTP Status Code **400**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||none|
|» message|string|true|none||none|

HTTP Status Code **401**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||none|
|» message|string|true|none||none|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||none|
|» message|string|true|none||none|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||none|
|» message|string|true|none||none|

## PATCH ユーザプロフィール更新

PATCH /api/transcendence/user

すでに存在するユーザプロフィールを更新する際に使用する

> Body Parameters

```json
{
  "name": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Authorization|header|string| no |none|
|Content-Type|header|string| no |none|
|body|body|object| no |none|
|» name|body|string| yes |名前|

> Response Examples

> 200 Response

```json
{
  "name": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|nameが重複している。
名前制限に引っかかる|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|認証トークンが一致しない|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» name|string|true|none||名前|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

## POST 画像アップロード

POST /transcendence/user/{user_id}/image

> Body Parameters

```yaml
image: ""

```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|user_id|path|string| yes |none|
|id|query|string| no |ID番号|
|Authorization|header|string| no |none|
|body|body|object| no |none|
|» image|body|string(binary)| no |none|

> Response Examples

> 200 Response

```json
{
  "image_path": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» image_path|string|true|none||none|

# オンライン

## GET RatingHistory

GET /api/users/{user_id}/stats

特定のユーザのUserGameStats, RatingHistoryを取得する

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|user_id|path|string| yes |none|
|game_type|query|string| no |none|

> Response Examples

> 200 Response

```json
{
  "currentRating": 0,
  "highestRating": 0,
  "totalWins": 0,
  "totalLosses": 0,
  "lastPlayedAt": "string",
  "ratingHistory": [
    {
      "date": "string",
      "rating": 0
    }
  ]
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|none|Inline|
|404|[Not Found](https://tools.ietf.org/html/rfc7231#section-6.5.4)|none|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» currentRating|number|true|none||none|
|» highestRating|number|true|none||none|
|» totalWins|number|true|none||none|
|» totalLosses|number|true|none||none|
|» lastPlayedAt|string|true|none||none|
|» ratingHistory|[object]|true|none||none|
|»» date|string|true|none||none|
|»» rating|integer|true|none||none|

## GET オンラインホーム画面

GET /api/transcendence/home

オンライン対戦ホーム
ユーザプロファイル、フレンドリストを表示する

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Authorization|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "id": "string",
  "name": "string",
  "stats_link": "string",
  "friends": {
    "friend": {
      "id": "string",
      "nickname": "string",
      "stats_link": "string"
    }
  }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|OAuth認証が一致しない|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» id|string|true|none||ID番号|
|» name|string|true|none||名前|
|» stats_link|string|true|none||none|
|» friends|object|true|none||none|
|»» friend|object|true|none||none|
|»»» id|string|true|none||none|
|»»» nickname|string|true|none||none|
|»»» stats_link|string|true|none||none|

HTTP Status Code **401**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

## GET MatchHistory

GET /api/users/{user_id}/matches

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|user_id|path|string| yes |none|
|game_type|query|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|

> Response Examples

> 200 Response

```json
{
  "matches": [
    {
      "matchId": "m_123",
      "opponent": {
        "userId": "user_abc",
        "displayName": "Satoshi"
      },
      "result": "win",
      "score": "5-2",
      "playedAt": "2025-09-01T18:30:00Z"
    },
    {
      "matchId": "m_122",
      "opponent": {
        "userId": "user_xyz",
        "displayName": "Yuki"
      },
      "result": "lose",
      "score": "3-5",
      "playedAt": "2025-08-30T20:00:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 10,
    "totalMatches": 198,
    "hasNextPage": true
  }
}
```

> 400 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|none|Inline|
|404|[Not Found](https://tools.ietf.org/html/rfc7231#section-6.5.4)|none|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» matches|[object]|true|none||none|
|»» matchId|string|true|none||none|
|»» opponent|object|true|none||none|
|»»» userId|string|true|none||none|
|»»» displayName|string|true|none||none|
|»» result|string|true|none||none|
|»» score|string|true|none||none|
|»» playedAt|string|true|none||none|
|» pagination|object|true|none||none|
|»» currentPage|integer|true|none||none|
|»» totalPages|integer|true|none||none|
|»» totalMatches|integer|true|none||none|
|»» hasNextPage|boolean|true|none||none|

## POST フレンド追加

POST /api/transcendence/friends

> Body Parameters

```json
{
  "user_id": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Authorization|header|string| no |none|
|content-type|header|string| no |none|
|body|body|object| no |none|
|» user_id|body|string| yes |none|

> Response Examples

> 200 Response

```json
{
  "user_id": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|user_idが指定されていない|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|OAuth認証が一致しない|Inline|
|404|[Not Found](https://tools.ietf.org/html/rfc7231#section-6.5.4)|user_idの指定があるが、対象が存在しない|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» user_id|string|true|none||none|

HTTP Status Code **400**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **401**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **404**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

# オンライン/duel

## POST duelランダムルーム参加

POST /api/duel/random/join

参加可能なランダムroomテーブルから検索をする。
入るroomが0人の場合ownerになる。

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Authorization|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "room_matching_id": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|room_matching_idが指定されていない|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|OAuth認証が一致しない|Inline|
|404|[Not Found](https://tools.ietf.org/html/rfc7231#section-6.5.4)|room_matching_idが指定されているが、存在しない|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» room_matching_id|string|true|none||none|

HTTP Status Code **400**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **401**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **404**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

## POST duelカスタムルーム作成

POST /api/duel/room/create

デュエルカスタムマッチを作成するAPI
内部的にはあらかじめ作成しておいた空のroomのowner_idを作成者のidに変更し、wsの接続を試みる

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Authorization|header|string| no |none|

> Response Examples

> 201 Response

```json
{
  "room_matching_id": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|201|[Created](https://tools.ietf.org/html/rfc7231#section-6.3.2)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|game_typeの指定がない、存在しないgame_type|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|OAuth認証が一致しない|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **201**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» room_matching_id|string|true|none||duel, 2on2, 4on4|

HTTP Status Code **400**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **401**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

## POST duelカスタムルーム参加

POST /api/duel/room/{room_matching_id}/join

room_matching_idが参加するマッチを指定する。

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|room_matching_id|path|string| yes |none|
|Authorization|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "room_matching_id": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|room_matching_idが指定されていない|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|OAuth認証が一致しない|Inline|
|404|[Not Found](https://tools.ietf.org/html/rfc7231#section-6.5.4)|room_matching_idが指定されているが、存在しない|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» room_matching_id|string|true|none||none|

HTTP Status Code **400**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **401**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **404**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

## POST duelマッチ作成

POST /api/duel/room/{room_id}/match

人数が揃ったduelRoomからmatchを生成する

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|room_id|path|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# オンライン/tournament

## POST tournamentカスタムマッチ作成

POST /api/tournament/room/create

トーナメントカスタムマッチを作成するAPI
内部的にはあらかじめ作成しておいた空のroomのowner_idを作成者のidに変更し、wsの接続を試みる

> Body Parameters

```json
{
  "user_id": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Authorization|header|string| no |none|
|body|body|object| no |none|
|» user_id|body|string| yes |4, 8|

> Response Examples

> 201 Response

```json
{
  "room_matching_id": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|201|[Created](https://tools.ietf.org/html/rfc7231#section-6.3.2)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|game_typeの指定がない|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|OAuth認証が一致しない|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **201**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» room_matching_id|string|true|none||none|

HTTP Status Code **400**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **401**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

## POST tournamentカスタムマッチ参加

POST /api/tournament/room/{room_matching_id}/join

room_matching_idが参加するマッチを指定する。

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|room_matching_id|path|string| yes |none|
|Authorization|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "room_matching_id": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|room_matching_idが指定されていない|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|OAuth認証が一致しない|Inline|
|404|[Not Found](https://tools.ietf.org/html/rfc7231#section-6.5.4)|room_matching_idが指定されているが、存在しない|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» room_matching_id|string|true|none||none|

HTTP Status Code **400**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **401**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **404**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

HTTP Status Code **503**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» error|string|true|none||エラー|
|» message|string|true|none||エラーメッセージ|

# Data Schema

