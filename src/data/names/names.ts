/**
 * Name pools for fictional characters. Names are combined at random; any resemblance to a real
 * person is coincidental. Pools are common given and family names, not a census sample.
 */
export interface NamePool {
  male: string[]
  female: string[]
  family: string[]
  /** Female family name = male form + this suffix (Slavic/Kazakh surnames). */
  femaleFamilySuffix?: string
}

export const MONGOLIAN = {
  male: ['Тэмүүлэн', 'Бат-Эрдэнэ', 'Ганбаатар', 'Төгөлдөр', 'Билгүүн', 'Мөнх-Эрдэнэ', 'Энхбаяр', 'Баярсайхан', 'Эрдэнэбат', 'Тэмүүжин', 'Отгонбаяр', 'Батбаяр', 'Ариунболд', 'Тулга', 'Мөнхбат', 'Гантулга', 'Нямдорж', 'Цогтбаатар', 'Бямбасүрэн', 'Даваажав', 'Хүслэн', 'Анхбаяр', 'Сүхбат', 'Түвшинбаяр', 'Батжаргал', 'Номуун', 'Билэгт', 'Гэрэлт-Од', 'Чинзориг', 'Эрхэс'],
  female: ['Анужин', 'Номин', 'Мишээл', 'Ариунзаяа', 'Сарнай', 'Оюунчимэг', 'Энхжин', 'Номин-Эрдэнэ', 'Солонго', 'Хулан', 'Уянга', 'Мөнхзул', 'Наранцэцэг', 'Болормаа', 'Цэцэгмаа', 'Энхтуяа', 'Отгонцэцэг', 'Гэрэлмаа', 'Мараал', 'Ариунаа', 'Үүрцайх', 'Индра', 'Сувд', 'Энхжаргал', 'Батцэцэг', 'Нандин', 'Тэнгэр', 'Хонгор', 'Есүй', 'Ану'],
}

/** Kazakh names, used for most births in Bayan-Ölgii (MODEL ASSUMPTION: 80%). */
/**
 * Engine v12: Mongolian given names split by sex using the National Statistics Office (1212.mn) data, read
 * 2026-12-10. Sources: the "Хамгийн түгээмэл нэр" top-50 in the population and household database
 * (https://www.1212.mn/mn/statistic/fun-statistic/given-name; that table has no sex column, so only names that
 * are clearly one sex are used) and NSO's top names for newborn boys and girls (2017, 2020, 2023, 2024).
 * Names used for both sexes (Лхагвасүрэн, Пүрэвсүрэн, Бямбасүрэн, Мягмарсүрэн, Азжаргал, Мөнхжаргал,
 * Алтангэрэл, Дөлгөөн) are left out so a name never reads as the wrong sex. Хүслэн is a girl's name here: the
 * NSO newborn tables list it under girls almost everywhere.
 */
export const MONGOLIAN_V12 = {
  male: [
    // 1212.mn top-50, all ages
    'Бат-Эрдэнэ', 'Тэмүүлэн', 'Төгөлдөр', 'Билгүүн', 'Мөнх-Эрдэнэ', 'Отгонбаяр', 'Батбаяр', 'Ананд', 'Мөнхбат', 'Гантулга', 'Анхбаяр', 'Ганзориг', 'Ганболд', 'Батжаргал', 'Энхбаяр', 'Баярсайхан', 'Баттулга', 'Ганбаатар', 'Тэмүүжин',
    // NSO top names for newborn boys
    'Эрхэс', 'Хангай', 'Тэнүүн', 'Түшиг', 'Анар', 'Түвшинбаяр', 'Ирмүүн', 'Чингүүн', 'Итгэл', 'Оргил', 'Соёмбо', 'Мөнхсүлд', 'Ариунболд', 'Билэгт', 'Мөнхбаяр', 'Одбаяр',
  ],
  female: [
    // 1212.mn top-50, all ages
    'Мишээл', 'Номин-Эрдэнэ', 'Хулан', 'Дөлгөөнөө', 'Энхжин', 'Нандин-Эрдэнэ', 'Амин-Эрдэнэ', 'Хүслэн', 'Алтанцэцэг', 'Болормаа', 'Анужин', 'Оюунчимэг', 'Энхжаргал', 'Хонгорзул', 'Энхтуяа', 'Эрдэнэчимэг', 'Мөнхцэцэг', 'Энэрэл', 'Наранцэцэг', 'Уянга', 'Батцэцэг', 'Нарантуяа', 'Оюунцэцэг', 'Баярмаа',
    // NSO top names for newborn girls
    'Сондор', 'Эгшиглэн', 'Анхилуун', 'Цэлмүүн', 'Цэлмэг', 'Аялгуу', 'Амингоо', 'Анударь', 'Маргад', 'Мөнхжин', 'Номин',
  ],
}

/** The Mongolian name pool a life uses: v12+ lives get the 1212.mn-checked pool, older lives keep theirs. */
export const mongolianPool = (engineVersion: number) => (engineVersion >= 12 ? MONGOLIAN_V12 : MONGOLIAN)

export const KAZAKH_MN = {
  male: ['Ерлан', 'Нурлан', 'Асхат', 'Бауыржан', 'Серік', 'Айбек', 'Дәулет', 'Мұрат'],
  female: ['Айгерім', 'Гүлнар', 'Динара', 'Жанар', 'Сәуле', 'Әйгерім', 'Аружан', 'Мөлдір'],
}

export const WORLD_NAMES: Record<string, NamePool> = {
  KOR: { family: ['Kim', 'Lee', 'Park', 'Choi', 'Jung', 'Kang'], male: ['Min-jun', 'Ji-ho', 'Seo-jun', 'Do-yun', 'Hyun-woo'], female: ['Seo-yeon', 'Ji-woo', 'Ha-eun', 'Min-seo', 'Soo-ah'] },
  JPN: { family: ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito'], male: ['Haruto', 'Ren', 'Sota', 'Yuto', 'Riku'], female: ['Yui', 'Hina', 'Sakura', 'Aoi', 'Mei'] },
  CHN: { family: ['Wang', 'Li', 'Zhang', 'Liu', 'Chen', 'Yang'], male: ['Wei', 'Hao', 'Jun', 'Yu', 'Zhiwei'], female: ['Fang', 'Jing', 'Xin', 'Yan', 'Meilin'] },
  USA: { family: ['Smith', 'Johnson', 'Williams', 'Brown', 'Garcia', 'Martinez', 'Lee'], male: ['James', 'Michael', 'Daniel', 'Noah', 'Ethan'], female: ['Emma', 'Olivia', 'Sophia', 'Ava', 'Mia'] },
  GBR: { family: ['Smith', 'Jones', 'Taylor', 'Brown', 'Wilson', 'Evans'], male: ['Oliver', 'George', 'Harry', 'Jack', 'Thomas'], female: ['Amelia', 'Olivia', 'Isla', 'Emily', 'Grace'] },
  DEU: { family: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer'], male: ['Lukas', 'Leon', 'Finn', 'Jonas', 'Paul'], female: ['Mia', 'Hannah', 'Emma', 'Lea', 'Sophie'] },
  FRA: { family: ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Petit'], male: ['Lucas', 'Hugo', 'Louis', 'Gabriel', 'Arthur'], female: ['Emma', 'Léa', 'Chloé', 'Manon', 'Camille'] },
  AUS: { family: ['Smith', 'Jones', 'Williams', 'Brown', 'Wilson', 'Nguyen'], male: ['Jack', 'William', 'Oliver', 'Lucas', 'Henry'], female: ['Charlotte', 'Olivia', 'Isla', 'Ava', 'Chloe'] },
  CAN: { family: ['Smith', 'Tremblay', 'Martin', 'Roy', 'Brown', 'Wilson'], male: ['Liam', 'Noah', 'William', 'Félix', 'Benjamin'], female: ['Olivia', 'Emma', 'Charlotte', 'Léa', 'Chloe'] },
  IND: { family: ['Sharma', 'Patel', 'Singh', 'Kumar', 'Reddy', 'Iyer'], male: ['Aarav', 'Arjun', 'Rohan', 'Vikram', 'Rahul'], female: ['Ananya', 'Priya', 'Diya', 'Kavya', 'Isha'] },
  RUS: { family: ['Иванов', 'Смирнов', 'Кузнецов', 'Попов', 'Соколов'], male: ['Александр', 'Дмитрий', 'Максим', 'Иван', 'Артём'], female: ['Анастасия', 'Мария', 'Анна', 'Екатерина', 'Дарья'], femaleFamilySuffix: 'а' },
  KAZ: { family: ['Ахметов', 'Жумабаев', 'Касымов', 'Нурланов', 'Сериков'], male: ['Нурлан', 'Ерлан', 'Асхат', 'Арман', 'Данияр'], female: ['Айгерим', 'Динара', 'Жанар', 'Сауле', 'Алия'], femaleFamilySuffix: 'а' },
  THA: { family: ['Saetang', 'Srisuk', 'Wongsa', 'Chaiyaporn', 'Boonmee'], male: ['Somchai', 'Anan', 'Krit', 'Nattapong', 'Prasert'], female: ['Siriporn', 'Ploy', 'Kanya', 'Malee', 'Naree'] },
  SGP: { family: ['Tan', 'Lim', 'Lee', 'Ng', 'Wong', 'Kumar'], male: ['Wei Jie', 'Jun Hao', 'Ryan', 'Arif', 'Ethan'], female: ['Hui Min', 'Xin Yi', 'Nur Aisyah', 'Priya', 'Chloe'] },
  VNM: { family: ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ'], male: ['Minh', 'Huy', 'Khang', 'Bảo', 'Phúc'], female: ['Linh', 'Lan', 'Mai', 'Ngọc', 'Trang'] },
  BRA: { family: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Pereira', 'Costa'], male: ['Miguel', 'Arthur', 'Gabriel', 'Lucas', 'Pedro'], female: ['Helena', 'Alice', 'Laura', 'Maria', 'Júlia'] },
  NGA: { family: ['Okafor', 'Adeyemi', 'Bello', 'Eze', 'Ibrahim', 'Okonkwo'], male: ['Chinedu', 'Emeka', 'Tunde', 'Musa', 'Ifeanyi'], female: ['Ngozi', 'Amaka', 'Funmi', 'Aisha', 'Chiamaka'] },
  SWE: { family: ['Andersson', 'Johansson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson'], male: ['William', 'Liam', 'Hugo', 'Elias', 'Oscar'], female: ['Alice', 'Maja', 'Elsa', 'Astrid', 'Wilma'] },
  NOR: { family: ['Hansen', 'Johansen', 'Olsen', 'Larsen', 'Andersen', 'Pedersen'], male: ['Jakob', 'Emil', 'Noah', 'Filip', 'Aksel'], female: ['Nora', 'Emma', 'Ella', 'Sofie', 'Ingrid'] },
}

/**
 * Engine v11: more given names per country, so big families don't run out of names and no two siblings or
 * children share one. Added to the pools above only for lives started under v11 (older lives keep theirs).
 */
export const MORE_GIVEN: Record<string, { male: string[]; female: string[] }> = {
  KOR: { male: ['Joon-young', 'Tae-yang', 'Woo-jin', 'Sung-min', 'Jae-won', 'Dong-hyun', 'Si-woo'], female: ['Ye-jin', 'Su-bin', 'Na-yeon', 'Eun-ji', 'Ji-min', 'Chae-won', 'Yu-na'] },
  JPN: { male: ['Kaito', 'Takumi', 'Daiki', 'Kenta', 'Shota', 'Hiroshi', 'Yamato'], female: ['Mio', 'Rin', 'Akari', 'Yuna', 'Haruka', 'Nanami', 'Koharu'] },
  CHN: { male: ['Ming', 'Lei', 'Bo', 'Tao', 'Jian', 'Qiang', 'Chen'], female: ['Li', 'Hua', 'Ying', 'Xiu', 'Lan', 'Ning', 'Yue'] },
  USA: { male: ['Liam', 'Benjamin', 'Lucas', 'Henry', 'Jacob', 'Samuel', 'David'], female: ['Isabella', 'Charlotte', 'Amelia', 'Harper', 'Ella', 'Grace', 'Chloe'] },
  GBR: { male: ['Noah', 'Leo', 'Arthur', 'Oscar', 'Charlie', 'Freddie', 'Alfie'], female: ['Ava', 'Lily', 'Freya', 'Poppy', 'Ella', 'Florence', 'Sophie'] },
  DEU: { male: ['Ben', 'Elias', 'Noah', 'Felix', 'Maximilian', 'Emil', 'Anton'], female: ['Emilia', 'Lina', 'Marie', 'Clara', 'Ella', 'Lena', 'Frieda'] },
  FRA: { male: ['Jules', 'Adam', 'Nathan', 'Raphaël', 'Léo', 'Paul', 'Tom'], female: ['Jade', 'Louise', 'Alice', 'Inès', 'Lina', 'Rose', 'Anna'] },
  AUS: { male: ['Noah', 'Thomas', 'James', 'Leo', 'Charlie', 'Hudson', 'Lachlan'], female: ['Amelia', 'Mia', 'Grace', 'Ruby', 'Matilda', 'Zoe', 'Harper'] },
  CAN: { male: ['Lucas', 'Jacob', 'Thomas', 'Ethan', 'Logan', 'Owen', 'Nathan'], female: ['Alice', 'Sophia', 'Emily', 'Florence', 'Rosalie', 'Ava', 'Maya'] },
  IND: { male: ['Aditya', 'Karan', 'Sai', 'Vivaan', 'Ishaan', 'Kabir', 'Dev'], female: ['Aditi', 'Meera', 'Neha', 'Pooja', 'Sanya', 'Riya', 'Tara'] },
  RUS: { male: ['Михаил', 'Сергей', 'Никита', 'Андрей', 'Егор', 'Кирилл', 'Павел'], female: ['Мария', 'Анна', 'Дарья', 'Елена', 'Полина', 'Виктория', 'Ксения'] },
  KAZ: { male: ['Айбек', 'Ержан', 'Темирлан', 'Алихан', 'Бекзат', 'Даурен', 'Мади'], female: ['Аружан', 'Динара', 'Жанар', 'Камила', 'Мадина', 'Сабина', 'Томирис'] },
  THA: { male: ['Chaiwat', 'Kittisak', 'Pongsak', 'Surasak', 'Thanakorn', 'Wichai', 'Arthit'], female: ['Pimchanok', 'Ratana', 'Sumalee', 'Wanida', 'Nok', 'Ladda', 'Orathai'] },
  SGP: { male: ['Darren', 'Zhi Hao', 'Haziq', 'Rajesh', 'Marcus', 'Kai Xuan', 'Irfan'], female: ['Jia Hui', 'Siti', 'Kavitha', 'Rachel', 'Shu Ting', 'Farah', 'Mei Ling'] },
  VNM: { male: ['Anh', 'Dũng', 'Hải', 'Long', 'Nam', 'Quân', 'Tuấn'], female: ['Hà', 'Hoa', 'Hương', 'Thảo', 'Vy', 'Yến', 'Nhung'] },
  BRA: { male: ['Rafael', 'Davi', 'Bernardo', 'Heitor', 'Matheus', 'Thiago', 'João'], female: ['Beatriz', 'Manuela', 'Sofia', 'Valentina', 'Isabela', 'Luiza', 'Cecília'] },
  NGA: { male: ['Chukwuemeka', 'Oluwaseun', 'Abubakar', 'Obinna', 'Segun', 'Kelechi', 'Yusuf'], female: ['Adaeze', 'Folake', 'Halima', 'Nkechi', 'Temitope', 'Zainab', 'Ifeoma'] },
  SWE: { male: ['Lucas', 'Oliver', 'Alexander', 'Adam', 'Axel', 'Nils', 'Leo'], female: ['Ebba', 'Freja', 'Olivia', 'Saga', 'Selma', 'Agnes', 'Ella'] },
  NOR: { male: ['Lukas', 'Oskar', 'Isak', 'Magnus', 'Henrik', 'Sander', 'William'], female: ['Olivia', 'Leah', 'Maja', 'Sara', 'Frida', 'Thea', 'Ida'] },
}

/** Engine v11: more Kazakh given names for Bayan-Ölgii families. */
export const MORE_KAZAKH_MN = {
  male: ['Бекзат', 'Ержан', 'Қайрат', 'Мейрам', 'Талғат', 'Ерболат'],
  female: ['Гүлжан', 'Ақмарал', 'Назерке', 'Салтанат', 'Жұлдыз', 'Мейрамгүл'],
}
