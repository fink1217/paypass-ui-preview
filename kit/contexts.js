/*
 * 情境包：十種場所各自「誰會來、出門怎麼出、找誰幫忙、門機上該出現哪些選項」。
 * 主題只管長相，場所差異全部在這裡，兩者可以任意搭配。
 */
window.HT = window.HT || {};

/** giver：碼是誰給的，沒寫就是 helper；helper：門口的人該找誰 */
/** 出口類型：gate＝門內也有一台門機，出門刷同一張碼；button＝門內只有出門按鈕，不認人 */
HT.contexts = {
  worksite: {
    id: 'worksite', name: '工地', who: '師傅、工班主管、廠商、訪客',
    exit: 'gate', theme: 'dots', cam: 'site', helper: '工務所',
    passLine: '{time} 已記錄進場', byeTitle: '辛苦了', byeLine: '{time} 已記錄離場',
    main: ['call', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: false, unit: false,
    expiredDo: '請工班主管重發一張'
  },
  office: {
    id: 'office', name: '辦公室', who: '員工、訪客、廠商',
    exit: 'gate', theme: 'haze', cam: 'office', helper: '櫃台', giver: '邀請你的人',
    passLine: '{time} 已記錄進門', byeTitle: '慢走', byeLine: '{time} 已記錄離開',
    main: ['bell', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: false, unit: false,
    expiredDo: '請跟邀請你的人要新的'
  },
  dorm: {
    id: 'dorm', name: '宿舍', who: '住宿生、訪客、管理員',
    exit: 'button', theme: 'jelly', cam: 'lobby', helper: '管理員', giver: '邀請你的人',
    passLine: '歡迎回來', byeTitle: '慢走', byeLine: '',
    main: ['bell', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: false, unit: true,
    expiredDo: '請跟邀請你的人要新的'
  },
  hotel: {
    id: 'hotel', name: '旅宿', who: '房客、同行的人、房務、櫃台',
    exit: 'button', theme: 'lantern', cam: 'lobby', helper: '櫃台',
    passLine: '歡迎回來', byeTitle: '慢走', byeLine: '',
    main: ['call', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: false, unit: false,
    expiredDo: '請到櫃台處理'
  },
  home: {
    id: 'home', name: '住家', who: '住戶、家人、訪客、外送、清潔',
    exit: 'button', theme: 'dusk', cam: 'lobby', helper: '管理員', giver: '邀請你的人',
    passLine: '歡迎回家', byeTitle: '慢走', byeLine: '',
    main: ['bell', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: false, unit: true,
    expiredDo: '請跟邀請你的人要新的'
  },
  cowork: {
    id: 'cowork', name: '共享空間', who: '會員、單次客、訪客',
    exit: 'gate', theme: 'haze', cam: 'office', helper: '服務人員',
    passLine: '可以用到 {until}', byeTitle: '慢走', byeLine: '{time} 已記錄離開',
    main: ['visitor', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: true, unit: false,
    expiredDo: '請打開 LINE 續約或延長'
  },
  gym: {
    id: 'gym', name: '健身房', who: '會員、教練、單次客',
    exit: 'gate', theme: 'court', cam: 'gym', helper: '櫃台',
    passLine: '會籍到 {member}', byeTitle: '慢走', byeLine: '{time} 已記錄離開',
    main: ['visitor', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: true, unit: false,
    expiredDo: '請打開 LINE 續約'
  },
  venue: {
    id: 'venue', name: '付費場館', who: '預約的人、同行的人、會員',
    exit: 'gate', theme: 'ticket', cam: 'gym', helper: '值班人員',
    passLine: '可以用到 {until}', byeTitle: '慢走', byeLine: '{time} 已記錄離開',
    main: ['visitor', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: true, unit: false,
    expiredDo: '請打開 LINE 延長或重新預約'
  },
  event: {
    id: 'event', name: '包場活動', who: '主辦人、名單上的來賓、布置廠商',
    exit: 'gate', theme: 'lightdoor', cam: 'lobby', helper: '主辦人',
    passLine: '已經幫你簽到', byeTitle: '慢走', byeLine: '{time} 已記錄離開',
    main: ['visitor', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: false, unit: false,
    expiredDo: '請聯絡主辦人'
  },
  other: {
    id: 'other', name: '其他', who: '成員、月票與季票、訪客',
    exit: 'gate', theme: 'lightdoor', cam: 'office', helper: '管理員',
    passLine: '{time} 已記錄進門', byeTitle: '慢走', byeLine: '{time} 已記錄離開',
    main: ['bell', 'help'], menu: ['visitor', 'pin', 'call'], walkIn: true, unit: false,
    expiredDo: '請打開 LINE 續約'
  }
};
/** 每個場所的門機都能換語言；哪裡不要，就給那個場所 langs: null */
for (const c of Object.values(HT.contexts)) if (!('langs' in c)) c.langs = ['中文', 'English', '日本語'];
HT.contextOrder = ['home', 'hotel', 'dorm', 'office', 'cowork', 'gym', 'venue', 'event', 'worksite', 'other'];
