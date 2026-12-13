// Localized labels for this visual slice; example challenge messages are intentional English defaults.
import { settingsLabel } from './settings-i18n.js';
const keys=['preview','appearance','state','gauge','panel','sub','side','timer','splits','stats','attempt','number','reverse','timerPosition','message','normal','checkpointNear','checkpoint','goalNear','success','failureNear','failure','standard','segments','circle','gradient','none','compact','touch','hidden','left','right','top','bottom','reset','undo','redo','locked','elapsed','rate','matches','remaining','final','restore','inactive'];
const rows={
 ja:['UIプレビュー（記録・保存なし）','Tally 表示プレビュー','状態','ゲージ','操作パネル','サブカウンター','サブの位置','タイマー','チェックポイント時間','統計','挑戦回数','数値','減少ゲージ','タイマー位置','メッセージ','通常','段階直前','段階達成','最終直前','成功','失敗直前','失敗','標準','セグメント','円形','グラデーション','なし','コンパクト','タッチ','非表示','左','右','上','下','リセット','元に戻す','やり直す','ロック','経過時間','勝率','試合数','残り','最終時間','見本を初期化','内部処理は次フェーズ'],
 en:['UI preview (no records or saving)','Tally display preview','State','Gauge','Control panel','Secondary counter','Secondary position','Timer','Checkpoint times','Statistics','Attempt','Number','Shrinking gauge','Timer position','Message','Normal','Near checkpoint','Checkpoint','Near goal','Success','Near failure','Failure','Standard','Segments','Circle','Gradient','None','Compact','Touch','Hidden','Left','Right','Top','Bottom','Reset','Undo','Redo','Lock','Elapsed time','Win rate','Matches','Remaining','Final time','Reset preview','Logic in next phase'],
 ko:['UI 미리보기 (기록 및 저장 없음)','Tally 표시 미리보기','상태','게이지','조작 패널','보조 카운터','보조 위치','타이머','체크포인트 시간','통계','도전 횟수','숫자','감소 게이지','타이머 위치','메시지','일반','단계 직전','단계 달성','목표 직전','성공','실패 직전','실패','표준','세그먼트','원형','그라데이션','없음','간결형','터치','숨김','왼쪽','오른쪽','위','아래','초기화','실행 취소','다시 실행','잠금','경과 시간','승률','경기 수','남은 수','최종 시간','미리보기 초기화','다음 단계에서 작동'],
 zh:['界面预览（不记录或保存）','Tally 显示预览','状态','进度条','操作面板','副计数器','副计数器位置','计时器','检查点时间','统计','挑战次数','数字','递减进度条','计时器位置','消息','正常','接近检查点','达到检查点','接近目标','成功','接近失败','失败','标准','分段','圆形','渐变','无','紧凑','触屏','隐藏','左','右','上','下','重置','撤销','重做','锁定','经过时间','胜率','比赛数','剩余','最终时间','重置预览','下一阶段实现逻辑'],
 es:['Vista previa (sin registros ni guardado)','Vista previa de Tally','Estado','Indicador','Panel de control','Contador secundario','Posición secundaria','Temporizador','Tiempos de hitos','Estadísticas','Intento','Número','Barra decreciente','Posición del temporizador','Mensaje','Normal','Cerca del hito','Hito alcanzado','Cerca de la meta','Éxito','Cerca del fallo','Fallo','Estándar','Segmentos','Circular','Degradado','Ninguno','Compacto','Táctil','Oculto','Izquierda','Derecha','Arriba','Abajo','Reiniciar','Deshacer','Rehacer','Bloquear','Tiempo transcurrido','Victorias %','Partidas','Restantes','Tiempo final','Reiniciar vista','Lógica en la próxima fase']
};
const extraKeys=["mainAppearance","subAppearance","name","color","nameVisible","goalVisible","percentVisible","mode","total","remainingMode","percentage","current","unit","thickness","length","radius","trackOpacity","fillOpacity","resetItem","hex"];
const extraRows={
  "ja": [
    "メインカウンター",
    "サブカウンター",
    "名称",
    "基本色",
    "名称表示",
    "目標値表示",
    "達成率表示",
    "数値形式",
    "累計",
    "残り数",
    "割合",
    "現在値のみ",
    "単位",
    "太さ",
    "長さ",
    "角丸",
    "背景不透明度",
    "進捗不透明度",
    "項目を初期化",
    "HEXカラー"
  ],
  "en": [
    "Main counter",
    "Secondary counter",
    "Name",
    "Base color",
    "Show name",
    "Show goal",
    "Show progress %",
    "Value format",
    "Total",
    "Remaining",
    "Percentage",
    "Current only",
    "Unit",
    "Thickness",
    "Length",
    "Corner radius",
    "Track opacity",
    "Fill opacity",
    "Reset item",
    "HEX color"
  ],
  "ko": [
    "주 카운터",
    "보조 카운터",
    "이름",
    "기본 색상",
    "이름 표시",
    "목표 표시",
    "진행률 표시",
    "숫자 형식",
    "누계",
    "남은 수",
    "백분율",
    "현재값만",
    "단위",
    "두께",
    "길이",
    "모서리 반경",
    "배경 불투명도",
    "진행 불투명도",
    "항목 초기화",
    "HEX 색상"
  ],
  "zh": [
    "主计数器",
    "副计数器",
    "名称",
    "基础颜色",
    "显示名称",
    "显示目标",
    "显示进度百分比",
    "数值格式",
    "累计",
    "剩余",
    "百分比",
    "仅当前值",
    "单位",
    "粗细",
    "长度",
    "圆角",
    "背景不透明度",
    "进度不透明度",
    "重置项目",
    "HEX 颜色"
  ],
  "es": [
    "Contador principal",
    "Contador secundario",
    "Nombre",
    "Color base",
    "Mostrar nombre",
    "Mostrar meta",
    "Mostrar progreso %",
    "Formato del valor",
    "Total",
    "Restante",
    "Porcentaje",
    "Solo valor actual",
    "Unidad",
    "Grosor",
    "Longitud",
    "Radio de esquina",
    "Opacidad del fondo",
    "Opacidad del progreso",
    "Restablecer campo",
    "Color HEX"
  ]
};
const buttonLabels={
 "mainButtons": [
  "メイン操作ボタン",
  "Main controls",
  "주 조작 버튼",
  "主操作按钮",
  "Controles principales"
 ],
 "subButtons": [
  "サブ操作ボタン",
  "Secondary controls",
  "보조 조작 버튼",
  "副操作按钮",
  "Controles secundarios"
 ],
 "custom_enabled": [
  "カスタムボタン表示",
  "Show custom buttons",
  "사용자 버튼 표시",
  "显示自定义按钮",
  "Mostrar botones personalizados"
 ],
 "custom_arbitrary": [
  "任意値入力",
  "Custom amount",
  "임의 값 입력",
  "任意数值",
  "Cantidad libre"
 ],
 "custom_direct": [
  "現在値直接編集",
  "Edit current value",
  "현재값 편집",
  "编辑当前值",
  "Editar valor actual"
 ],
 "custom_button": [
  "ボタン",
  "Button",
  "버튼",
  "按钮",
  "Botón"
 ],
 "custom_label": [
  "表示名",
  "Label",
  "표시 이름",
  "显示名称",
  "Etiqueta"
 ],
 "custom_delta": [
  "増減値",
  "Delta",
  "증감값",
  "增减值",
  "Incremento"
 ],
 "custom_visible": [
  "表示",
  "Visible",
  "표시",
  "可见",
  "Visible"
 ],
 "custom_icon": [
  "アイコン",
  "Icon",
  "아이콘",
  "图标",
  "Icono"
 ],
 "icon_none": [
  "なし",
  "None",
  "없음",
  "无",
  "Ninguno"
 ],
 "icon_plus": [
  "プラス",
  "Plus",
  "더하기",
  "加号",
  "Más"
 ],
 "icon_minus": [
  "マイナス",
  "Minus",
  "빼기",
  "减号",
  "Menos"
 ],
 "icon_arrowUp": [
  "上矢印",
  "Up arrow",
  "위 화살표",
  "上箭头",
  "Flecha arriba"
 ],
 "icon_arrowDown": [
  "下矢印",
  "Down arrow",
  "아래 화살표",
  "下箭头",
  "Flecha abajo"
 ],
 "icon_star": [
  "星",
  "Star",
  "별",
  "星形",
  "Estrella"
 ],
 "button_size": [
  "文字サイズ",
  "Text size",
  "글자 크기",
  "文字大小",
  "Tamaño de texto"
 ],
 "button_width": [
  "幅",
  "Width",
  "너비",
  "宽度",
  "Ancho"
 ],
 "button_height": [
  "高さ",
  "Height",
  "높이",
  "高度",
  "Altura"
 ],
 "button_gap": [
  "間隔",
  "Spacing",
  "간격",
  "间距",
  "Espaciado"
 ],
 "button_radius": [
  "角丸",
  "Radius",
  "모서리",
  "圆角",
  "Radio"
 ],
 "button_opacity": [
  "不透明度",
  "Opacity",
  "불투명도",
  "不透明度",
  "Opacidad"
 ],
 "custom_slider": [
  "スライダー",
  "Slider",
  "슬라이더",
  "滑块",
  "Deslizador"
 ],
 "custom_number": [
  "数値",
  "Number",
  "숫자",
  "数值",
  "Número"
 ],
 "custom_up": [
  "上へ",
  "Move up",
  "위로",
  "上移",
  "Subir"
 ],
 "custom_down": [
  "下へ",
  "Move down",
  "아래로",
  "下移",
  "Bajar"
 ],
 "custom_remove": [
  "削除",
  "Remove",
  "삭제",
  "删除",
  "Eliminar"
 ],
 "custom_add": [
  "追加",
  "Add",
  "추가",
  "添加",
  "Añadir"
 ],
 "custom_apply": [
  "適用",
  "Apply",
  "적용",
  "应用",
  "Aplicar"
 ]
};
const typographyLabels={
 "type_main": [
  "メイン文字設定",
  "Main typography",
  "주 카운터 글꼴",
  "主计数器文字",
  "Tipografía principal"
 ],
 "type_sub": [
  "サブ文字設定",
  "Secondary typography",
  "보조 카운터 글꼴",
  "副计数器文字",
  "Tipografía secundaria"
 ],
 "type_priority": [
  "数字は状態色を優先。メッセージは状態別設定が個別指定された場合に優先します。",
  "State colors take priority for values. Explicit state message overrides take priority for messages.",
  "숫자는 상태 색상이 우선이며 메시지는 상태별 지정이 우선합니다.",
  "数字优先使用状态色；消息优先使用独立状态设置。",
  "El valor prioriza el color de estado; el mensaje prioriza sus ajustes específicos."
 ],
 "type_name": [
  "名称",
  "Name",
  "이름",
  "名称",
  "Nombre"
 ],
 "type_current": [
  "現在値",
  "Current value",
  "현재값",
  "当前值",
  "Valor actual"
 ],
 "type_goal": [
  "目標値・単位",
  "Goal / unit",
  "목표값 / 단위",
  "目标值 / 单位",
  "Meta / unidad"
 ],
 "type_percent": [
  "達成率",
  "Progress percentage",
  "달성률",
  "达成率",
  "Porcentaje"
 ],
 "type_message": [
  "メッセージ",
  "Message",
  "메시지",
  "消息",
  "Mensaje"
 ],
 "type_font": [
  "フォント",
  "Font",
  "글꼴",
  "字体",
  "Fuente"
 ],
 "type_font_sans": [
  "サンセリフ",
  "Sans serif",
  "산세리프",
  "无衬线",
  "Sans serif"
 ],
 "type_font_mono": [
  "等幅",
  "Monospace",
  "고정폭",
  "等宽",
  "Monoespaciada"
 ],
 "type_font_serif": [
  "セリフ",
  "Serif",
  "세리프",
  "衬线",
  "Serif"
 ],
 "type_customColor": [
  "文字色を指定",
  "Custom text color",
  "텍스트 색상 지정",
  "自定义文字颜色",
  "Color de texto personalizado"
 ],
 "type_color": [
  "文字色",
  "Text color",
  "텍스트 색상",
  "文字颜色",
  "Color del texto"
 ],
 "type_outline": [
  "輪郭のみ（縁取り幅が必要）",
  "Outline only (requires stroke width)",
  "윤곽만 (테두리 두께 필요)",
  "仅轮廓（需要描边宽度）",
  "Solo contorno (requiere grosor)"
 ],
 "type_strokeColor": [
  "縁取り色",
  "Stroke color",
  "테두리 색상",
  "描边颜色",
  "Color del contorno"
 ],
 "type_shadow": [
  "影を表示",
  "Show shadow",
  "그림자 표시",
  "显示阴影",
  "Mostrar sombra"
 ],
 "type_shadowColor": [
  "影の色",
  "Shadow color",
  "그림자 색상",
  "阴影颜色",
  "Color de sombra"
 ],
 "type_scale": [
  "文字サイズ（%）",
  "Text scale (%)",
  "글자 크기 (%)",
  "文字大小 (%)",
  "Escala de texto (%)"
 ],
 "type_weight": [
  "太さ",
  "Weight",
  "굵기",
  "字重",
  "Grosor"
 ],
 "type_spacing": [
  "字間（px）",
  "Letter spacing (px)",
  "자간 (px)",
  "字间距 (px)",
  "Espaciado (px)"
 ],
 "type_stroke": [
  "縁取り幅（px）",
  "Stroke width (px)",
  "테두리 두께 (px)",
  "描边宽度 (px)",
  "Ancho del contorno (px)"
 ],
 "type_shadowX": [
  "影の横位置（px）",
  "Shadow X (px)",
  "그림자 X (px)",
  "阴影 X (px)",
  "Sombra X (px)"
 ],
 "type_shadowY": [
  "影の縦位置（px）",
  "Shadow Y (px)",
  "그림자 Y (px)",
  "阴影 Y (px)",
  "Sombra Y (px)"
 ],
 "type_shadowBlur": [
  "影のぼかし（px）",
  "Shadow blur (px)",
  "그림자 흐림 (px)",
  "阴影模糊 (px)",
  "Difuminado (px)"
 ],
 "type_reset": [
  "この文字を初期化",
  "Reset this text style",
  "이 글꼴 설정 초기화",
  "重置此文字样式",
  "Restablecer este texto"
 ],
 "type_file": [
  "カスタムフォント（TTF/OTF/WOFF2）",
  "Custom font (TTF/OTF/WOFF2)",
  "사용자 글꼴 (TTF/OTF/WOFF2)",
  "自定义字体（TTF/OTF/WOFF2）",
  "Fuente personalizada (TTF/OTF/WOFF2)"
 ],
 "type_file_note": [
  "ファイル読み込みは次のフェーズ。現在は見本のみ。",
  "File loading is for the next phase. Preview only.",
  "파일 불러오기는 다음 단계에서 지원합니다. 미리보기 전용.",
  "文件加载将在下一阶段实现。目前仅为预览。",
  "La carga de archivos se implementará en la siguiente fase. Solo vista previa."
 ]
};
const messageLabels={
 "msg_settings": [
  "状態別メッセージ",
  "State messages",
  "상태별 메시지",
  "状态消息",
  "Mensajes por estado"
 ],
 "msg_note": [
  "状態ごとに編集。再生で表示時間を確認できます。直前は静的表示のみ。",
  "Edit each state. Replay checks display time; near-goal states stay static.",
  "상태별 편집. 재생으로 표시 시간을 확인합니다. 직전 상태는 정적 표시.",
  "逐状态编辑。播放可检查显示时长；接近目标时仅静态显示。",
  "Edita cada estado. Reproduce para comprobar la duración; los avisos previos son estáticos."
 ],
 "msg_enabled": [
  "この状態のメッセージ表示",
  "Show this state message",
  "이 상태 메시지 표시",
  "显示此状态消息",
  "Mostrar mensaje de este estado"
 ],
 "msg_text": [
  "メッセージ内容",
  "Message text",
  "메시지 내용",
  "消息内容",
  "Texto del mensaje"
 ],
 "msg_stateColor": [
  "数字・ゲージの状態色",
  "State color for value and gauge",
  "숫자·게이지 상태 색상",
  "数字与进度条状态色",
  "Color de estado del valor e indicador"
 ],
 "msg_color": [
  "メッセージ色",
  "Message color",
  "메시지 색상",
  "消息颜色",
  "Color del mensaje"
 ],
 "msg_customColor": [
  "個別の色を使用",
  "Use state-specific color",
  "상태별 색상 사용",
  "使用独立颜色",
  "Usar color específico"
 ],
 "msg_customScale": [
  "個別サイズを使用",
  "Use state-specific scale",
  "상태별 크기 사용",
  "使用独立大小",
  "Usar escala específica"
 ],
 "msg_customWeight": [
  "個別の太さを使用",
  "Use state-specific weight",
  "상태별 굵기 사용",
  "使用独立字重",
  "Usar grosor específico"
 ],
 "msg_position": [
  "表示位置",
  "Message position",
  "표시 위치",
  "显示位置",
  "Posición del mensaje"
 ],
 "msg_pos_above": [
  "数値の上",
  "Above value",
  "숫자 위",
  "数值上方",
  "Encima del valor"
 ],
 "msg_pos_below": [
  "数値の下",
  "Below value",
  "숫자 아래",
  "数值下方",
  "Debajo del valor"
 ],
 "msg_pos_afterGauge": [
  "ゲージの下",
  "After gauge",
  "게이지 아래",
  "进度条下方",
  "Después del indicador"
 ],
 "msg_scale": [
  "文字サイズ（%）",
  "Message scale (%)",
  "글자 크기 (%)",
  "文字大小 (%)",
  "Escala del mensaje (%)"
 ],
 "msg_weight": [
  "文字の太さ",
  "Message weight",
  "글자 굵기",
  "文字字重",
  "Grosor del mensaje"
 ],
 "msg_duration": [
  "表示時間（秒）",
  "Duration (seconds)",
  "표시 시간 (초)",
  "显示时长（秒）",
  "Duración (segundos)"
 ],
 "msg_persistent": [
  "終了状態の間は表示を維持します。",
  "Remains visible throughout the final state.",
  "종료 상태 동안 계속 표시합니다.",
  "结束状态期间持续显示。",
  "Permanece visible durante el estado final."
 ],
 "msg_preview": [
  "表示時間をプレビュー",
  "Preview display duration",
  "표시 시간 미리보기",
  "预览显示时长",
  "Previsualizar duración"
 ],
 "msg_reset": [
  "この状態を初期化",
  "Reset this state",
  "이 상태 초기화",
  "重置此状态",
  "Restablecer este estado"
 ]
};
export function label(lang,key){const own=settingsLabel(lang,key);if(own!==null)return own;if(Object.hasOwn(messageLabels,key))return messageLabels[key][['ja','en','ko','zh','es'].indexOf(lang)]||messageLabels[key][1];if(Object.hasOwn(typographyLabels,key))return typographyLabels[key][['ja','en','ko','zh','es'].indexOf(lang)]||typographyLabels[key][1];if(Object.hasOwn(buttonLabels,key))return buttonLabels[key][['ja','en','ko','zh','es'].indexOf(lang)]||buttonLabels[key][1];const extra=extraKeys.indexOf(key);if(extra>=0)return (extraRows[lang]||extraRows.en)[extra];const i=keys.indexOf(key);return (rows[lang]||rows.en)[i]||key;}
export const previewStrings=Object.fromEntries(Object.entries(rows).map(([lang,values])=>[lang,{'tool.preview.appearance':values[1]}]));
