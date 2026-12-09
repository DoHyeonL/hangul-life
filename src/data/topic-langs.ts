// 카테고리 이름 외국어 표기 (기획안 4장: 이주배경 주민·학생이 익숙한 말로 알아볼 수 있게)
// 기획안의 21개 언어 (한국어 제외 20개). '생활 · 음식점'은 기획안 번역표 그대로예요.
// 나머지 카테고리는 각 나라에서 간판·안내에 쓰는 말로 옮긴 초안이라, 공식 적용 전에 원어민 검수가 필요해요.
export const LANGS = [
  { id: "vi", label: "Tiếng Việt" },
  { id: "zh", label: "中文(简体)" },
  { id: "tw", label: "中文(繁體)" },
  { id: "en", label: "English" },
  { id: "tl", label: "Filipino" },
  { id: "th", label: "ไทย" },
  { id: "ja", label: "日本語" },
  { id: "uz", label: "Oʻzbekcha" },
  { id: "mn", label: "Монгол" },
  { id: "km", label: "ខ្មែរ" },
  { id: "id", label: "Bahasa Indonesia" },
  { id: "ne", label: "नेपाली" },
  { id: "my", label: "မြန်မာ" },
  { id: "si", label: "සිංහල" },
  { id: "bn", label: "বাংলা" },
  { id: "ur", label: "اردو", rtl: true },
  { id: "ru", label: "Русский" },
  { id: "ms", label: "Bahasa Melayu" },
  { id: "lo", label: "ລາວ" },
  { id: "hi", label: "हिन्दी" },
] as const;

export type LangId = (typeof LANGS)[number]["id"];

export const TOPIC_NAMES: Record<string, Record<LangId, string>> = {
  food: {
    vi: "Sinh hoạt · Nhà hàng", zh: "生活 · 餐厅", tw: "生活 · 餐廳", en: "Daily Life · Restaurant",
    tl: "Pang-araw-araw na buhay · Restawran", th: "ชีวิตประจำวัน · ร้านอาหาร", ja: "生活 · 飲食店",
    uz: "Kundalik hayot · Restoran", mn: "Өдөр тутмын амьдрал · Хоолны газар", km: "ជីវិតប្រចាំថ្ងៃ · ភោជនីយដ្ឋាន",
    id: "Kehidupan sehari-hari · Restoran", ne: "दैनिक जीवन · भोजनालय", my: "နေ့စဉ်ဘဝ · စားသောက်ဆိုင်",
    si: "දෛනික ජීවිතය · ආපනශාලාව", bn: "দৈনন্দিন জীবন · রেস্তোরাঁ", ur: "روزمرہ زندگی · ریستوران",
    ru: "Повседневная жизнь · Ресторан", ms: "Kehidupan harian · Restoran", lo: "ຊີວິດປະຈຳວັນ · ຮ້ານອາຫານ",
    hi: "दैनिक जीवन · भोजनालय",
  },
  work: {
    vi: "Công việc", zh: "工作", tw: "工作", en: "Work", tl: "Trabaho", th: "การทำงาน", ja: "仕事",
    uz: "Ish", mn: "Ажил", km: "ការងារ", id: "Pekerjaan", ne: "काम", my: "အလုပ်", si: "රැකියාව",
    bn: "কাজ", ur: "کام", ru: "Работа", ms: "Pekerjaan", lo: "ການເຮັດວຽກ", hi: "काम",
  },
  hobby: {
    vi: "Giải trí · Sở thích", zh: "休闲 · 爱好", tw: "休閒 · 興趣", en: "Leisure · Hobbies", tl: "Libangan · Hilig",
    th: "พักผ่อน · งานอดิเรก", ja: "余暇 · 趣味", uz: "Dam olish · Hobbi", mn: "Чөлөөт цаг · Хобби",
    km: "ការកម្សាន្ត · ចំណង់ចំណូលចិត្ត", id: "Waktu luang · Hobi", ne: "फुर्सद · शोख", my: "အားလပ်ချိန် · ဝါသနာ",
    si: "විවේකය · විනෝදාංශ", bn: "অবসর · শখ", ur: "فرصت · مشغلہ", ru: "Досуг · Хобби", ms: "Masa lapang · Hobi",
    lo: "ເວລາວ່າງ · ງານອະດິເລກ", hi: "अवकाश · शौक",
  },
  school: {
    vi: "Giáo dục con cái", zh: "子女教育", tw: "子女教育", en: "Children's Education", tl: "Edukasyon ng anak",
    th: "การศึกษาของลูก", ja: "子どもの教育", uz: "Farzandlar taʼlimi", mn: "Хүүхдийн боловсрол",
    km: "ការអប់រំកូន", id: "Pendidikan anak", ne: "बालबालिकाको शिक्षा", my: "သားသမီးပညာရေး",
    si: "දරුවන්ගේ අධ්‍යාපනය", bn: "সন্তানের শিক্ষা", ur: "بچوں کی تعلیم", ru: "Образование детей",
    ms: "Pendidikan anak-anak", lo: "ການສຶກສາຂອງລູກ", hi: "बच्चों की शिक्षा",
  },
  hospital: {
    vi: "Bệnh viện · Nhà thuốc", zh: "医院 · 药店", tw: "醫院 · 藥局", en: "Hospital · Pharmacy", tl: "Ospital · Botika",
    th: "โรงพยาบาล · ร้านขายยา", ja: "病院 · 薬局", uz: "Shifoxona · Dorixona", mn: "Эмнэлэг · Эмийн сан",
    km: "មន្ទីរពេទ្យ · ឱសថស្ថាន", id: "Rumah sakit · Apotek", ne: "अस्पताल · औषधि पसल", my: "ဆေးရုံ · ဆေးဆိုင်",
    si: "රෝහල · ෆාමසිය", bn: "হাসপাতাল · ফার্মেসি", ur: "ہسپتال · فارمیسی", ru: "Больница · Аптека",
    ms: "Hospital · Farmasi", lo: "ໂຮງໝໍ · ຮ້ານຂາຍຢາ", hi: "अस्पताल · फ़ार्मेसी",
  },
  office: {
    vi: "Cơ quan nhà nước · Ngân hàng", zh: "政府机关 · 银行", tw: "政府機關 · 銀行", en: "Government Office · Bank",
    tl: "Tanggapan ng gobyerno · Bangko", th: "หน่วยงานราชการ · ธนาคาร", ja: "役所 · 銀行", uz: "Davlat idoralari · Bank",
    mn: "Төрийн байгууллага · Банк", km: "ស្ថាប័នរដ្ឋ · ធនាគារ", id: "Kantor pemerintah · Bank",
    ne: "सरकारी कार्यालय · बैंक", my: "အစိုးရရုံး · ဘဏ်", si: "රජයේ කාර්යාල · බැංකුව", bn: "সরকারি অফিস · ব্যাংক",
    ur: "سرکاری دفتر · بینک", ru: "Госучреждения · Банк", ms: "Pejabat kerajaan · Bank", lo: "ຫ້ອງການລັດ · ທະນາຄານ",
    hi: "सरकारी दफ़्तर · बैंक",
  },
  transport: {
    vi: "Giao thông", zh: "交通", tw: "交通", en: "Transportation", tl: "Transportasyon", th: "การเดินทาง", ja: "交通",
    uz: "Transport", mn: "Нийтийн тээвэр", km: "ការធ្វើដំណើរ", id: "Transportasi", ne: "यातायात", my: "ခရီးသွားလာရေး",
    si: "ප්‍රවාහනය", bn: "পরিবহন", ur: "ٹرانسپورٹ", ru: "Транспорт", ms: "Pengangkutan", lo: "ການເດີນທາງ", hi: "परिवहन",
  },
  home: {
    vi: "Nhà · Gia đình", zh: "家 · 家庭", tw: "家 · 家庭", en: "Home · Family", tl: "Bahay · Pamilya",
    th: "บ้าน · ครอบครัว", ja: "家 · 家族", uz: "Uy · Oila", mn: "Гэр · Гэр бүл", km: "ផ្ទះ · គ្រួសារ",
    id: "Rumah · Keluarga", ne: "घर · परिवार", my: "အိမ် · မိသားစု", si: "නිවස · පවුල", bn: "বাড়ি · পরিবার",
    ur: "گھر · خاندان", ru: "Дом · Семья", ms: "Rumah · Keluarga", lo: "ເຮືອນ · ຄອບຄົວ", hi: "घर · परिवार",
  },
};
