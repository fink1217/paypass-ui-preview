/*
 * 其他語言的字句。哪些場所要給人選語言，由情境的 langs 決定；八套主題、十種場所的字都在這裡。
 * key 是語言列上的字；tag 給 lang 屬性，主題用 :lang(en)、:lang(ja) 調版面。
 * label：中文按鈕字 → 這個語言。
 * who、ask：門口該找的人 → 這個語言（ask 用在句子裡）。句子裡的 {who}、{Who}、{ask}、{giver} 照場所換成該找的人。
 * line：情境裡的句子 → 這個語言；page 裡寫 '@passLine'、'@expiredDo' 就是查這張表。
 * page：一個畫面一份，寫了的欄位換掉中文，沒寫的照中文。open：可以自己報名的場所改用這份；at：某個場所改用這份。
 * 日文不放「、。」：台灣字型的標點在正中間，日文要在左下角，所以改用全形空白斷句。
 * {time}、{from}、{until}、{member}、{door}、{name}、{left} 由門機填。只給客人看的畫面；設定與安裝是工作人員在用，維持中文。
 */
(function () {
  const HT = (window.HT = window.HT || {});
  HT.words = {
    English: {
      tag: 'en', gap: ' ',
      label: {
        返回: 'Back', 取消: 'Cancel', 知道了: 'OK', 再試一次: 'Try again', 再通知一次: 'Call again', 登記: 'Register', 先不要: 'Not now',
        需要協助: 'Help', 輸入密碼: 'Enter PIN', 我是訪客: 'I\'m a visitor', 還沒有通行碼: 'No pass yet', 按門鈴: 'Doorbell',
        呼叫櫃台: 'Front desk', 呼叫工務所: 'Site office', 呼叫管理員: 'Call manager', 呼叫主辦人: 'Call host', 呼叫值班人員: 'Call staff', 呼叫服務人員: 'Call staff'
      },
      who: { 櫃台: 'front desk', 工務所: 'site office', 管理員: 'manager', 主辦人: 'host', 值班人員: 'staff', 服務人員: 'staff', 邀請你的人: 'host' },
      ask: { 櫃台: 'the front desk', 工務所: 'the site office', 管理員: 'the manager', 主辦人: 'the host', 值班人員: 'our staff', 服務人員: 'our staff', 邀請你的人: 'your host' },
      line: {
        '歡迎回來': 'Welcome back', '歡迎回家': 'Welcome home', '{time} 已記錄進場': 'Checked in at {time}', '{time} 已記錄進門': 'Checked in at {time}',
        '可以用到 {until}': 'Access until {until}', '會籍到 {member}': 'Member until {member}', '已經幫你簽到': 'You\'re checked in', '單次入場': 'One visit', '班表到 {until}': 'On shift until {until}',
        '請到櫃台處理': 'Please go to the front desk', '請跟邀請你的人要新的': 'Ask your host for a new one', '請工班主管重發一張': 'Ask your crew lead for a new one', '請聯絡主辦人': 'Please ask the host',
        '請打開 LINE 續約': 'Renew on LINE', '請打開 LINE 續約或延長': 'Renew or extend on LINE', '請打開 LINE 延長或重新預約': 'Extend or rebook on LINE'
      },
      page: {
        'main-search': { lines: ['Scan', 'your pass'], sub: 'Hold it below' },
        'main-aligned': { lines: ['Checking'], sub: 'Or just scan your pass' },
        'main-unrec': { lines: ['No match'], sub: 'Scan your pass, or take off your mask', note: 'Hold it below' },
        'main-offline': { lines: ['Scan', 'your pass'], sub: 'No internet. Face check is off', note: 'Hold it below' },
        'scanning': { lines: ['Reading'], sub: 'Keep your phone still' },
        'pass-face': { lines: ['Come in'], sub: '@passLine' },
        'pass-qr': { lines: ['Come in'], sub: '@passLine' },
        'pass-visitor': { lines: ['Come in'], sub: 'Valid until {until}', name: 'Visitor', note: 'Invited by {name}' },
        'exit-pass': { lines: ['Goodbye'], sub: 'Left at {time}' },
        'exit-overtime': { lines: ['Goodbye'], sub: 'Time exceeded. See LINE for the fee' },
        'reg-pass': { lines: ['All set'], sub: 'Next time, just look at the camera' },
        'reject-qr': { lines: ['Pass', 'expired'], sub: '@expiredDo' },
        'reject-used': { lines: ['Already', 'used'], sub: 'Please ask {giver}' },
        'reject-revoked': { lines: ['Pass', 'disabled'], sub: 'Please ask {ask}' },
        'reject-wrongdoor': { lines: ['Wrong', 'door'], sub: 'Please use {door}' },
        'reject-unknown': { lines: ['Can\'t read', 'this pass'], sub: 'Open your pass again and retry' },
        'reject-time': { lines: ['Too', 'early'], sub: '{from} is your entry time' },
        'reject-late': { lines: ['Your time', 'has ended'], sub: 'Please ask {giver}' },
        'reject-face': { lines: ['Not set up', 'for this door'], sub: 'Please ask {ask}' },
        'reject-gen': { lines: ['Can\'t', 'enter yet'], sub: 'Please pay on LINE' },
        'lang': { lines: ['Language'] },
        'help': { lines: ['Need help?'] },
        'visitor': { lines: ['I\'m a visitor'], steps: ['Ask your host to send you a pass on LINE', 'When it arrives, scan it below'] },
        'pin': { lines: ['Enter PIN'], ok: 'OK', clear: 'Clear' },
        'pin-error': { lines: ['Wrong PIN'], sub: 'Try again', ok: 'OK', clear: 'Clear' },
        'pin-unit': { lines: ['Room number'], ok: 'Next', clear: 'Clear' },
        'bell-room': { lines: ['Which room?'], ok: 'Ring', clear: 'Clear' },
        'pin-cooldown': { lines: ['PIN', 'paused'], sub: 'Face and pass still work', unit: 'until you can try again' },
        'lk-locked': { lines: ['Too many', 'tries'], sub: 'Use your pass, or ask {ask}', unit: 'until you can try again' },
        'bell-sent': { lines: ['Ringing'], sub: 'Please wait at the door' },
        'call-sent': { lines: ['Calling', '{who}'], sub: 'Please wait at the door' },
        'call-accepted': { lines: ['{Who}', 'got it'], sub: 'Working on it. Please wait' },
        'call-noanswer': { lines: ['No answer', 'yet'], sub: 'Please call (duty phone)' },
        'call-unknown': { lines: ['Not sure', 'it was sent'], sub: 'Please wait. Don\'t press again' },
        'reg-scan': { lines: ['Register', 'your face'], sub: 'Scan the code from LINE below' },
        'reg-choice': { lines: ['Register', 'your face?'], sub: 'Your pass works without it', note: '{left} seconds to choose' },
        'reg-capture': { lines: ['Look at', 'the camera'], sub: 'Registering' },
        'lk-wait': { lines: ['Opening'], sub: 'Please wait' },
        'lk-down': { lines: ['Door did', 'not open'], sub: 'Please try again' },
        'ud-idle-hotel': { lines: ['Out of', 'service'], sub: 'Please ask {ask}' },
        'ud-na': { lines: ['Not open', 'yet'], sub: 'Please use another way in' }
      },
      open: {
        'visitor': { lines: ['No pass yet'], steps: ['Scan the QR by the door with LINE', 'Sign up or pay to get your pass', 'Hold your pass below'] },
        'reject-used': { sub: 'See LINE for your latest pass' },
        'reject-late': { sub: 'Please book again on LINE' }
      },
      at: { home: { 'pin-unit': { lines: ['Unit number'] }, 'bell-room': { lines: ['Which unit?'] } } }
    },
    日本語: {
      tag: 'ja', gap: '',
      label: {
        返回: '戻る', 取消: '取消', 知道了: 'OK', 再試一次: 'もう一度', 再通知一次: 'もう一度呼ぶ', 登記: '登録', 先不要: '今はしない',
        需要協助: 'ヘルプ', 輸入密碼: '暗証番号', 我是訪客: '訪問の方', 還沒有通行碼: 'QRがない方', 按門鈴: 'ベル',
        呼叫櫃台: 'フロント', 呼叫工務所: '現場事務所', 呼叫管理員: '管理人を呼ぶ', 呼叫主辦人: '主催者を呼ぶ', 呼叫值班人員: 'スタッフを呼ぶ', 呼叫服務人員: 'スタッフを呼ぶ'
      },
      who: { 櫃台: 'フロント', 工務所: '現場事務所', 管理員: '管理人', 主辦人: '主催者', 值班人員: 'スタッフ', 服務人員: 'スタッフ', 邀請你的人: '招待した方' },
      line: {
        '歡迎回來': 'おかえりなさい', '歡迎回家': 'おかえりなさい', '{time} 已記錄進場': '{time} 入場を記録', '{time} 已記錄進門': '{time} 入室を記録',
        '可以用到 {until}': '{until} まで使えます', '會籍到 {member}': '会員期限　{member}', '已經幫你簽到': '受付しました', '單次入場': '1回入場', '班表到 {until}': '{until} までの勤務',
        '請到櫃台處理': 'フロントへお越しください', '請跟邀請你的人要新的': '招待した方に　再発行をご依頼ください', '請工班主管重發一張': '職長に　再発行をご依頼ください', '請聯絡主辦人': '主催者にご連絡ください',
        '請打開 LINE 續約': 'LINEで更新してください', '請打開 LINE 續約或延長': 'LINEで　更新か延長をしてください', '請打開 LINE 延長或重新預約': 'LINEで　延長か再予約をしてください'
      },
      page: {
        'main-search': { lines: ['QRを', 'かざす'], sub: 'こちらへ' },
        'main-aligned': { lines: ['確認中'], sub: 'QRをかざしても入れます' },
        'main-unrec': { lines: ['認識できず'], sub: 'QRをかざすか　マスクを外してください', note: 'こちらへ' },
        'main-offline': { lines: ['QRを', 'かざす'], sub: 'ネットがないため　顔認証は休止中', note: 'こちらへ' },
        'scanning': { lines: ['読み取り中'], sub: 'そのままお待ちください' },
        'pass-face': { lines: ['どうぞ'], sub: '@passLine' },
        'pass-qr': { lines: ['どうぞ'], sub: '@passLine' },
        'pass-visitor': { lines: ['どうぞ'], sub: '{until} まで有効', name: '訪問の方', note: '{name}様のご招待' },
        'exit-pass': { lines: ['お気をつけて'], sub: '{time} 退出を記録' },
        'exit-overtime': { lines: ['お気をつけて'], sub: '超過料金は　LINEでご確認ください' },
        'reg-pass': { lines: ['登録しました'], sub: '次回から顔認証で入れます' },
        'reject-qr': { lines: ['QRの期限が', '切れました'], sub: '@expiredDo' },
        'reject-used': { lines: ['このQRは', '使用済み'], sub: '{giver}にご連絡ください' },
        'reject-revoked': { lines: ['このQRは', '無効です'], sub: '{who}にご連絡ください' },
        'reject-wrongdoor': { lines: ['ドアが', '違います'], sub: '{door}へどうぞ' },
        'reject-unknown': { lines: ['QRが', '読めません'], sub: 'QRを表示し直してください' },
        'reject-time': { lines: ['まだ', '入れません'], sub: '{from} から入れます' },
        'reject-late': { lines: ['時間が', '過ぎました'], sub: '{giver}にご連絡ください' },
        'reject-face': { lines: ['このドアは', '未登録です'], sub: '{who}にご連絡ください' },
        'reject-gen': { lines: ['今は', '入れません'], sub: 'LINEでお支払いください' },
        'help': { lines: ['お困りですか'] },
        'visitor': { lines: ['訪問の方'], steps: ['招待した方から　LINEでQRを受け取ってください', '届いたら　QRを下にかざしてください'] },
        'pin': { lines: ['暗証番号'], ok: '決定', clear: '消す' },
        'pin-error': { lines: ['違います'], sub: 'もう一度入力', ok: '決定', clear: '消す' },
        'pin-unit': { lines: ['お部屋番号'], ok: '次へ', clear: '消す' },
        'bell-room': { lines: ['お部屋番号'], ok: '呼ぶ', clear: '消す' },
        'pin-cooldown': { lines: ['暗証番号は', '一時停止'], sub: '顔とQRは使えます', unit: '後に入力できます' },
        'lk-locked': { lines: ['何度も', '違いました'], sub: 'QRを使うか　{who}へ', unit: '後に入力できます' },
        'bell-sent': { lines: ['呼び出し中'], sub: 'ドアの前でお待ちください' },
        'call-sent': { lines: ['{who}に', '連絡中'], sub: 'ドアの前でお待ちください' },
        'call-accepted': { lines: ['{who}が', '承りました'], sub: '対応中です　お待ちください' },
        'call-noanswer': { lines: ['まだ', '応答なし'], sub: '（当番電話）におかけください' },
        'call-unknown': { lines: ['届いたか', 'わかりません'], sub: '押し直さず　お待ちください' },
        'reg-scan': { lines: ['顔の登録'], sub: 'LINEの登録コードをどうぞ' },
        'reg-choice': { lines: ['顔を登録', 'しますか？'], sub: '登録なしでもQRで入れます', note: '{left} 秒後に閉じます' },
        'reg-capture': { lines: ['カメラを', '見てください'], sub: '登録中' },
        'lk-wait': { lines: ['解錠中'], sub: 'お待ちください' },
        'lk-down': { lines: ['ドアが', '開きません'], sub: 'もう一度お試しください' },
        'ud-idle-hotel': { lines: ['休止中'], sub: '{who}にご連絡ください' },
        'ud-na': { lines: ['まだ', '使えません'], sub: '別の方法をご利用ください' }
      },
      open: {
        'visitor': { lines: ['QRがない方'], steps: ['ドア横のQRを　LINEで読み取ってください', '登録かお支払いの後　LINEにQRが届きます', '届いたQRを　下にかざしてください'] },
        'reject-used': { sub: 'LINEで　最新のQRをご確認ください' },
        'reject-late': { sub: 'LINEで　予約し直してください' }
      },
      at: {}
    }
  };
  HT.words.日本語.ask = HT.words.日本語.who;   // 日文放進句子不用變
})();
