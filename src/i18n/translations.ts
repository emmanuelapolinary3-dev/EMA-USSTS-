import { Language, TeacherRole, SchoolLevel, AcademicTerm, EmploymentType, Gender, AppRoute } from '../types/models';

export interface Translations {
  app: {
    name: string;
    subtitle: string;
    signOut: string;
    installApp: string;
    installIOS: string;
    iosGuideTitle: string;
    iosGuideStep1: string;
    iosGuideStep2: string;
    offlineBanner: string;
    loading: string;
    setupProfilePrompt: string;
  };
  nav: {
    sectionCore: string;
    sectionAcademics: string;
    sectionFinance: string;
    dashboard: string;
    students: string;
    subjects: string;
    teachers: string;
    subjectTeachers: string;
    settings: string;
    attendance: string;
    timetable: string;
    exams: string;
    results: string;
    resultsAnalysis: string;
    reportCards: string;
    certificates: string;
    examTimetable: string;
    parentSms: string;
    headPortal: string;
    academicPortal: string;
    examBudget: string;
    examPayments: string;
    budgetLetters: string;
    dutyLetters: string;
    phaseB: string;
    phaseC: string;
    menu: string;
    closeMenu: string;
  };
  common: {
    save: string;
    saving: string;
    cancel: string;
    close: string;
    delete: string;
    edit: string;
    add: string;
    create: string;
    search: string;
    filter: string;
    all: string;
    clearFilters: string;
    actions: string;
    confirm: string;
    confirmDeleteTitle: string;
    selectedCount: string;
    selectAll: string;
    none: string;
    optional: string;
    required: string;
    noResults: string;
    year: string;
    term: string;
    level: string;
    classLabel: string;
    stream: string;
    phone: string;
    name: string;
    code: string;
    back: string;
    downloadTemplate: string;
    importCsv: string;
    errorGeneric: string;
    savedSuccess: string;
    deletedSuccess: string;
    updatedSuccess: string;
    createdSuccess: string;
    offlineActionWarning: string;
  };
  levels: Record<SchoolLevel, string>;
  terms: Record<AcademicTerm, string>;
  genders: Record<Gender, string>;
  genderShort: Record<Gender, string>;
  employmentTypes: Record<EmploymentType, string>;
  roles: Record<TeacherRole, string>;
  signIn: {
    heading: string;
    subheading: string;
    cta: string;
    signingIn: string;
    feature1Title: string;
    feature1Desc: string;
    feature2Title: string;
    feature2Desc: string;
    feature3Title: string;
    feature3Desc: string;
    securityNote: string;
    campusCaption: string;
    authError: string;
  };
  dashboard: {
    welcome: string;
    defaultSchoolName: string;
    kpiClasses: string;
    kpiStudents: string;
    kpiTeachers: string;
    kpiSubjects: string;
    quickActionsTitle: string;
    quickActionsSubtitle: string;
    upcomingModulesTitle: string;
    genderSplitTitle: string;
    staffSplitTitle: string;
    setupBannerTitle: string;
    setupBannerDesc: string;
    setupBannerCta: string;
    dutySummaryTitle: string;
    dutyEmpty: string;
    manageDuty: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profileSection: string;
    schoolName: string;
    schoolNamePlaceholder: string;
    schoolShortName: string;
    schoolShortNamePlaceholder: string;
    schoolLevel: string;
    region: string;
    regionPlaceholder: string;
    academicYear: string;
    currentTerm: string;
    language: string;
    saveProfile: string;
    logoSection: string;
    logoHint: string;
    uploadLogo: string;
    resetLogo: string;
    logoSaved: string;
    logoReset: string;
    logoError: string;
    classBuilderSection: string;
    classBuilderSubtitle: string;
    presetClassesLabel: string;
    customClassName: string;
    customClassPlaceholder: string;
    classLevelLabel: string;
    streamGridLabel: string;
    streamLettersLabel: string;
    aLevelCombosLabel: string;
    customStreamLabel: string;
    customStreamPlaceholder: string;
    addCustomStream: string;
    uniteStreamsLabel: string;
    uniteStreamsHint: string;
    createUnitedStream: string;
    selectedForUnite: string;
    savedUnitedLabel: string;
    registerClassBtn: string;
    registerClassWithStreams: string;
    registeredClassesTitle: string;
    registeredClassesEmpty: string;
    noStream: string;
    classTeacherOptional: string;
    editClassTitle: string;
    deleteClassConfirm: string;
    classDeleteHasStudents: string;
    streamExists: string;
    uniteNeedTwo: string;
    classCreatedCount: string;
    localSmsSection: string;
    localSmsHint: string;
    localSmsKeyLabel: string;
    localSmsSenderLabel: string;
    localSmsSave: string;
    localSmsSaved: string;
    localSmsClear: string;
    pwaSection: string;
    pwaHint: string;
    pwaAlreadyInstalled: string;
    validationSchoolName: string;
    validationYear: string;
    validationClassName: string;
  };
  students: {
    title: string;
    subtitle: string;
    addStudent: string;
    editStudent: string;
    admissionNo: string;
    fullName: string;
    gender: string;
    classLabel: string;
    stream: string;
    customStreamPlaceholder: string;
    parentPhone: string;
    noClassesWarning: string;
    goToSettings: string;
    batchMove: string;
    batchDelete: string;
    batchMoveTitle: string;
    batchMoveTarget: string;
    batchMoveConfirm: string;
    batchDeleteConfirm: string;
    batchMovedSuccess: string;
    batchDeletedSuccess: string;
    emptyTitle: string;
    emptyDesc: string;
    filterAllClasses: string;
    filterAllStreams: string;
    filterAllGenders: string;
    csvTitle: string;
    csvSubtitle: string;
    csvColumnsHint: string;
    csvUploadBtn: string;
    csvTargetClass: string;
    csvPreviewTitle: string;
    csvValidRows: string;
    csvSkippedRows: string;
    csvImportNow: string;
    csvImportSuccess: string;
    csvNoValidRows: string;
    validationAdmission: string;
    validationFullName: string;
    validationClass: string;
    boysCount: string;
    girlsCount: string;
    totalCount: string;
  };
  subjects: {
    title: string;
    subtitle: string;
    addSubject: string;
    editSubject: string;
    name: string;
    code: string;
    level: string;
    assignedClass: string;
    allClassesOption: string;
    presetsTitle: string;
    presetsHint: string;
    addPreset: string;
    batchDelete: string;
    batchDeleteConfirm: string;
    emptyTitle: string;
    emptyDesc: string;
    filterAllLevels: string;
    filterAllClasses: string;
    validationName: string;
    validationCode: string;
  };
  teachers: {
    title: string;
    subtitle: string;
    addTeacher: string;
    editTeacher: string;
    fullName: string;
    shortCode: string;
    phone: string;
    subjectSummary: string;
    subjectSummaryPlaceholder: string;
    employmentType: string;
    role: string;
    assignedClass: string;
    noClassAssigned: string;
    dutyStartDate: string;
    dutyEndDate: string;
    filterAllRoles: string;
    filterAllEmployment: string;
    tabDirectory: string;
    tabDutyRoster: string;
    dutyTitle: string;
    dutySubtitle: string;
    addToDuty: string;
    pickTeacherTitle: string;
    pickTeacherSubtitle: string;
    noAvailableTeachers: string;
    selectTeacher: string;
    removeFromDuty: string;
    removeFromDutyConfirm: string;
    removedFromDutySuccess: string;
    addedToDutySuccess: string;
    dutyEmptyTitle: string;
    dutyEmptyDesc: string;
    emptyTitle: string;
    emptyDesc: string;
    validationName: string;
    validationShortCode: string;
    validationDutyDates: string;
    deleteConfirm: string;
  };
  subjectTeachers: {
    title: string;
    subtitle: string;
    addTeacher: string;
    editTeacher: string;
    preserveNote: string;
    emptyTitle: string;
    emptyDesc: string;
    shortCode: string;
    subjects: string;
    phone: string;
    employment: string;
    currentRole: string;
  };
  placeholders: {
    comingSoonLabel: string;
    phaseLabel: Record<'B' | 'C', string>;
    readyNote: string;
    returnDashboard: string;
    descriptions: Partial<Record<AppRoute, { title: string; summary: string; plannedItems: string[] }>>;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  SW: {
    app: {
      name: 'EMA (USSTS)',
      subtitle: 'Mfumo wa Usimamizi wa Shule',
      signOut: 'Ondoka',
      installApp: 'Weka Programu',
      installIOS: 'Weka kwenye iPhone',
      iosGuideTitle: 'Weka EMA (USSTS) kwenye iPhone / iPad',
      iosGuideStep1: 'Bonyeza kitufe cha Kushiriki (Share) chini ya kivinjari cha Safari.',
      iosGuideStep2: 'Shuka chini kisha uchague "Add to Home Screen".',
      offlineBanner: 'Hali ya Nje ya Mtandao — Data iliyohifadhiwa inatumika.',
      loading: 'Inapakia...',
      setupProfilePrompt: 'Kamilisha taarifa za shule',
    },
    nav: {
      sectionCore: 'Usimamizi Mkuu',
      sectionAcademics: 'Taaluma',
      sectionFinance: 'Milango, Bajeti & Barua',
      dashboard: 'Dashibodi',
      students: 'Wanafunzi',
      subjects: 'Masomo',
      teachers: 'Walimu & Zamu',
      subjectTeachers: 'Walimu wa Masomo',
      settings: 'Mipangilio',
      attendance: 'Mahudhurio',
      timetable: 'Ratiba ya Vipindi',
      exams: 'Enter Results',
      results: 'School Results',
      resultsAnalysis: 'School Results Analysis',
      reportCards: 'Ripoti za Wanafunzi',
      certificates: 'CERTIFICATE AWARDS',
      examTimetable: 'EXAM TIMETABLE GENERATOR',
      parentSms: 'SMS za Wazazi',
      headPortal: 'Lango la Mkuu',
      academicPortal: 'Lango la Taaluma',
      examBudget: 'Bajeti ya Mtihani',
      examPayments: 'Malipo ya Mtihani',
      budgetLetters: 'Barua za Bajeti',
      dutyLetters: 'Barua za Majukumu',
      phaseB: 'Awamu B',
      phaseC: 'Awamu C',
      menu: 'Menyu',
      closeMenu: 'Funga menyu',
    },
    common: {
      save: 'Hifadhi',
      saving: 'Inahifadhi...',
      cancel: 'Ghairi',
      close: 'Funga',
      delete: 'Futa',
      edit: 'Hariri',
      add: 'Ongeza',
      create: 'Unda',
      search: 'Tafuta...',
      filter: 'Chuja',
      all: 'Wote / Zote',
      clearFilters: 'Futa vichujio',
      actions: 'Vitendo',
      confirm: 'Thibitisha',
      confirmDeleteTitle: 'Thibitisha Kufuta',
      selectedCount: 'Waliochaguliwa',
      selectAll: 'Chagua wote',
      none: 'Hakuna',
      optional: 'Hiari',
      required: 'Lazima',
      noResults: 'Hakuna matokeo yanayolingana na utafutaji wako.',
      year: 'Mwaka',
      term: 'Muhula',
      level: 'Ngazi',
      classLabel: 'Darasa',
      stream: 'Mkondo',
      phone: 'Simu',
      name: 'Jina',
      code: 'Msimbo',
      back: 'Rudi',
      downloadTemplate: 'Pakua Kiolezo CSV',
      importCsv: 'Ingiza CSV',
      errorGeneric: 'Hitilafu imetokea. Tafadhali jaribu tena.',
      savedSuccess: 'Imehifadhiwa kikamilifu.',
      deletedSuccess: 'Imefutwa kikamilifu.',
      updatedSuccess: 'Imesasishwa kikamilifu.',
      createdSuccess: 'Imeundwa kikamilifu.',
      offlineActionWarning: 'Uko nje ya mtandao. Mabadiliko yatasawazishwa mtandao ukirejea.',
    },
    levels: {
      PRIMARY: 'Shule ya Msingi',
      O_LEVEL: 'Sekondari (O-Level)',
      A_LEVEL: 'Sekondari (A-Level)',
    },
    terms: {
      TERM_1: 'Muhula wa 1',
      TERM_2: 'Muhula wa 2',
    },
    genders: {
      M: 'Mvulana (M)',
      F: 'Msichana (F)',
    },
    genderShort: {
      M: 'M',
      F: 'F',
    },
    employmentTypes: {
      PERMANENT: 'Kudumu',
      CONTRACT: 'Mkataba',
    },
    roles: {
      CLASS_TEACHER: 'Mwalimu wa Darasa',
      SUBJECT_TEACHER: 'Mwalimu wa Somo',
      ACADEMIC: 'Mwalimu wa Taaluma',
      TEACHER_ON_DUTY: 'Mwalimu wa Zamu',
      DISCIPLINE: 'Mwalimu wa Nidhamu',
      COUNSELOR: 'Mshauri / Nasaha',
      MAINTENANCE: 'Matengenezo',
      ACCOUNTANT: 'Mhasibu',
      STOREKEEPER: 'Mtunza Stoo',
      EXAM_CONSTRUCTOR: 'Mtungaji wa Mtihani',
      EXAM_SUPERVISOR: 'Msimamizi wa Mtihani',
      EXAM_INVIGILATOR: 'Mlinzi wa Chumba cha Mtihani',
      EXAM_MARKER: 'Msahihishaji wa Mtihani',
      LAB_TECHNICIAN: 'Mtaalamu wa Maabara',
    },
    signIn: {
      heading: 'Usimamizi wa shule kwa mpangilio sahihi.',
      subheading: 'Simamia madarasa, mikondo, wanafunzi, masomo, walimu na zamu za shule katika mfumo mmoja salama wa Kiswahili na Kiingereza.',
      cta: 'Ingia kwa Google',
      signingIn: 'Inakuingiza...',
      feature1Title: 'Usajili na Mikondo',
      feature1Desc: 'Tengeneza madarasa, mikondo A–Z, michepuo ya A-Level na mikondo iliyounganishwa.',
      feature2Title: 'Orodha ya Wanafunzi',
      feature2Desc: 'Sajili, tafuta, hamisha kwa kundi na ingiza wanafunzi kwa CSV kwa urahisi.',
      feature3Title: 'Walimu na Zamu',
      feature3Desc: 'Fuatilia ajira (Kudumu / Mkataba), majukumu 14 na ratiba ya zamu bila marudio.',
      securityNote: 'Uingiaji unatumia akaunti ya Google pekee. Data yako inahifadhiwa salama kwenye Firestore.',
      campusCaption: 'EMA (USSTS) · Mfumo wa kisasa kwa shule za Tanzania',
      authError: 'Imeshindwa kuingia kwa Google. Tafadhali jaribu tena.',
    },
    dashboard: {
      welcome: 'Habari, karibu',
      defaultSchoolName: 'Shule Yako',
      kpiClasses: 'Madarasa',
      kpiStudents: 'Wanafunzi',
      kpiTeachers: 'Walimu',
      kpiSubjects: 'Masomo',
      quickActionsTitle: 'Ufikiaji wa Haraka',
      quickActionsSubtitle: 'Chagua sehemu unayotaka kusimamia sasa.',
      upcomingModulesTitle: 'Moduli Zinazofuata (Awamu C)',
      genderSplitTitle: 'Mgawanyo wa Wanafunzi',
      staffSplitTitle: 'Ajira za Walimu',
      setupBannerTitle: 'Kamilisha Mipangilio ya Shule',
      setupBannerDesc: 'Weka jina la shule, mwaka wa masomo, muhula na madarasa ili kuanza kusajili wanafunzi.',
      setupBannerCta: 'Fungua Mipangilio',
      dutySummaryTitle: 'Walimu wa Zamu Sasa',
      dutyEmpty: 'Hakuna mwalimu aliyewekwa kwenye zamu bado.',
      manageDuty: 'Dhibiti Zamu',
    },
    settings: {
      title: 'Mipangilio',
      subtitle: 'Taarifa za shule, nembo, madarasa, mikondo na muunganisho wa ndani.',
      profileSection: 'Wasifu wa Shule',
      schoolName: 'Jina la Shule',
      schoolNamePlaceholder: 'Mf. Shule ya Sekondari Mwanza',
      schoolShortName: 'Jina Fupi',
      schoolShortNamePlaceholder: 'Mf. MWZ SS',
      schoolLevel: 'Ngazi ya Shule',
      region: 'Mkoa',
      regionPlaceholder: 'Mf. Mwanza',
      academicYear: 'Mwaka wa Masomo',
      currentTerm: 'Muhula wa Sasa',
      language: 'Lugha ya Mfumo',
      saveProfile: 'Hifadhi Taarifa za Shule',
      logoSection: 'Nembo ya Shule',
      logoHint: 'Picha itapunguzwa kiotomatiki hadi upana/urefu wa juu 200px (Base64 <= 245,000 herufi) na kuhifadhiwa kwenye wasifu wa shule.',
      uploadLogo: 'Pakia Nembo',
      resetLogo: 'Ondoa Nembo',
      logoSaved: 'Nembo ya shule imehifadhiwa.',
      logoReset: 'Nembo ya shule imeondolewa.',
      logoError: 'Imeshindwa kusindika picha. Tafadhali chagua PNG au JPG ndogo zaidi.',
      classBuilderSection: 'Ujenzi wa Madarasa, Mikondo & Kuunganisha',
      classBuilderSubtitle: 'Chagua madarasa ya kawaida au ongeza jina jipya, kisha chagua mikondo ya kuunda.',
      presetClassesLabel: 'Madarasa ya Kawaida',
      customClassName: 'Jina la Darasa',
      customClassPlaceholder: 'Mf. FORM ONE au DARASA LA SABA',
      classLevelLabel: 'Ngazi ya Darasa',
      streamGridLabel: 'Chagua Mikondo ya Kuunda',
      streamLettersLabel: 'Herufi za Mikondo (A–Z)',
      aLevelCombosLabel: 'Michepuo ya A-Level',
      customStreamLabel: 'Ongeza Mkondo Mwingine',
      customStreamPlaceholder: 'Mf. EAST, SCIENCE, HKL2',
      addCustomStream: 'Ongeza Mkondo',
      uniteStreamsLabel: 'Unganisha Mikondo (Mf. A+B)',
      uniteStreamsHint: 'Chagua mikondo 2 au zaidi hapa chini ili kuunda mkondo mmoja uliounganishwa.',
      createUnitedStream: 'Unganisha Mikondo',
      selectedForUnite: 'Iliyochaguliwa',
      savedUnitedLabel: 'Mikondo Iliyounganishwa',
      registerClassBtn: 'Sajili Darasa (Bila Mkondo)',
      registerClassWithStreams: 'Sajili Darasa na Mikondo',
      registeredClassesTitle: 'Madarasa Yaliyosajiliwa',
      registeredClassesEmpty: 'Bado hakuna darasa lililosajiliwa. Tumia fomu hapo juu kuanza.',
      noStream: 'Bila Mkondo',
      classTeacherOptional: 'Mwalimu wa Darasa (hiari)',
      editClassTitle: 'Hariri Darasa',
      deleteClassConfirm: 'Una uhakika unataka kufuta darasa hili?',
      classDeleteHasStudents: 'Darasa hili lina wanafunzi. Wahamishe au wafute kwanza kabla ya kufuta darasa.',
      streamExists: 'Mkondo huu tayari upo.',
      uniteNeedTwo: 'Chagua angalau mikondo 2 ili kuiunganisha.',
      classCreatedCount: 'Madarasa yameundwa:',
      localSmsSection: 'Ufunguo wa SMS (Kwenye Kifaa Hiki Pekee)',
      localSmsHint: 'Kwa usalama, funguo za huduma za SMS zinahifadhiwa kwenye kivinjari hiki pekee (localStorage) na kamwe hazitumwi Firestore.',
      localSmsKeyLabel: 'API Key ya SMS',
      localSmsSenderLabel: 'Jina la Mtumaji (Sender ID)',
      localSmsSave: 'Hifadhi Kwenye Kifaa',
      localSmsSaved: 'Mipangilio ya SMS imehifadhiwa kwenye kivinjari hiki.',
      localSmsClear: 'Futa',
      pwaSection: 'Programu ya Simu & Kompyuta (PWA)',
      pwaHint: 'Weka EMA (USSTS) kwenye skrini ya kwanza kwa ufikiaji wa haraka.',
      pwaAlreadyInstalled: 'Programu tayari imewekwa kwenye kifaa hiki.',
      validationSchoolName: 'Jina la shule linahitajika (herufi 1–100).',
      validationYear: 'Mwaka lazima uwe kati ya 2020 na 2050.',
      validationClassName: 'Weka jina la darasa (herufi 1–40).',
    },
    students: {
      title: 'Wanafunzi',
      subtitle: 'Usajili, utafutaji, uhamisho wa kundi na uingizaji wa CSV.',
      addStudent: 'Sajili Mwanafunzi',
      editStudent: 'Hariri Mwanafunzi',
      admissionNo: 'Namba ya Usajili',
      fullName: 'Jina Kamili',
      gender: 'Jinsia',
      classLabel: 'Darasa',
      stream: 'Mkondo',
      customStreamPlaceholder: 'Andika mkondo mpya (hiari)',
      parentPhone: 'Simu ya Mzazi',
      noClassesWarning: 'Tafadhali sajili angalau darasa moja kwanza kwenye Mipangilio kabla ya kusajili wanafunzi.',
      goToSettings: 'Nenda Mipangilio',
      batchMove: 'Hamisha / Pandisha',
      batchDelete: 'Futa Waliochaguliwa',
      batchMoveTitle: 'Hamisha / Pandisha Wanafunzi',
      batchMoveTarget: 'Darasa Jipya',
      batchMoveConfirm: 'Hamisha Sasa',
      batchDeleteConfirm: 'Una uhakika unataka kufuta wanafunzi hawa waliochaguliwa?',
      batchMovedSuccess: 'Wanafunzi wamehamishwa kikamilifu.',
      batchDeletedSuccess: 'Wanafunzi wamefutwa kikamilifu.',
      emptyTitle: 'Hakuna Wanafunzi Bado',
      emptyDesc: 'Sajili mwanafunzi wa kwanza au tumia kitufe cha Ingiza CSV kupakia orodha yote.',
      filterAllClasses: 'Madarasa Yote',
      filterAllStreams: 'Mikondo Yote',
      filterAllGenders: 'Jinsia Zote',
      csvTitle: 'Ingiza Wanafunzi kwa CSV',
      csvSubtitle: 'Pakia faili la CSV lenye safu: admissionNo, fullName, gender (M/F), className, stream, parentPhone.',
      csvColumnsHint: 'Kichwa cha CSV kinachotambulika: admissionNo, fullName, gender, className, stream, parentPhone',
      csvUploadBtn: 'Chagua Faili la CSV',
      csvTargetClass: 'Darasa la Kawaida (ikiwa className haipo/hailingani)',
      csvPreviewTitle: 'Hakiki ya Data',
      csvValidRows: 'Safu sahihi',
      csvSkippedRows: 'Zilizorukwa',
      csvImportNow: 'Ingiza Wanafunzi',
      csvImportSuccess: 'Wanafunzi wameingizwa kikamilifu.',
      csvNoValidRows: 'Hakuna safu sahihi za kuingiza.',
      validationAdmission: 'Namba ya usajili inahitajika (herufi 1–30).',
      validationFullName: 'Jina kamili linahitajika (herufi 1–80).',
      validationClass: 'Chagua darasa lililosajiliwa.',
      boysCount: 'Wavulana',
      girlsCount: 'Wasichana',
      totalCount: 'Jumla',
    },
    subjects: {
      title: 'Masomo',
      subtitle: 'Simamia orodha ya masomo kwa ngazi na madarasa.',
      addSubject: 'Ongeza Somo',
      editSubject: 'Hariri Somo',
      name: 'Jina la Somo',
      code: 'Msimbo',
      level: 'Ngazi',
      assignedClass: 'Darasa (Hiari)',
      allClassesOption: 'Madarasa yote ya ngazi hii',
      presetsTitle: 'Masomo ya Kawaida',
      presetsHint: 'Bonyeza somo kuliongeza haraka kwenye orodha yako.',
      addPreset: 'Ongeza',
      batchDelete: 'Futa Yaliyochaguliwa',
      batchDeleteConfirm: 'Una uhakika unataka kufuta masomo yaliyochaguliwa?',
      emptyTitle: 'Hakuna Masomo Bado',
      emptyDesc: 'Ongeza somo jipya au chagua kutoka kwenye orodha ya masomo ya kawaida.',
      filterAllLevels: 'Ngazi Zote',
      filterAllClasses: 'Madarasa Yote',
      validationName: 'Jina la somo linahitajika (herufi 1–60).',
      validationCode: 'Msimbo wa somo unahitajika (herufi 1–12).',
    },
    teachers: {
      title: 'Walimu & Zamu',
      subtitle: 'Usajili wa walimu, ajira, majukumu 14 na ratiba ya zamu.',
      addTeacher: 'Sajili Mwalimu',
      editTeacher: 'Hariri Mwalimu',
      fullName: 'Jina Kamili',
      shortCode: 'Kifupi / Msimbo',
      phone: 'Namba ya Simu',
      subjectSummary: 'Masomo Anayofundisha',
      subjectSummaryPlaceholder: 'Mf. MATH, PHY',
      employmentType: 'Aina ya Ajira',
      role: 'Jukumu / Wadhifa',
      assignedClass: 'Darasa Analosimamia',
      noClassAssigned: 'Hakuna darasa',
      dutyStartDate: 'Tarehe ya Kuanza Zamu',
      dutyEndDate: 'Tarehe ya Kumaliza Zamu',
      filterAllRoles: 'Majukumu Yote',
      filterAllEmployment: 'Ajira Zote',
      tabDirectory: 'Orodha ya Walimu',
      tabDutyRoster: 'Zamu ya Walimu',
      dutyTitle: 'Zamu ya Walimu',
      dutySubtitle: 'Chagua walimu waliosajiliwa tu ambao hawapo kwenye zamu bado.',
      addToDuty: 'Weka kwenye Zamu',
      pickTeacherTitle: 'Chagua Mwalimu wa Zamu',
      pickTeacherSubtitle: 'Orodha hii inaonyesha walimu waliosajiliwa ambao hawajawekwa kwenye zamu.',
      noAvailableTeachers: 'Walimu wote waliosajiliwa tayari wako kwenye zamu, au hakuna mwalimu aliyesajiliwa bado.',
      selectTeacher: 'Chagua Mwalimu',
      removeFromDuty: 'Ondoa Kwenye Zamu',
      removeFromDutyConfirm: 'Mwalimu huyu ataondolewa kwenye zamu na jukumu lake litarejeshwa kuwa Mwalimu wa Somo (hatofutwa). Endelea?',
      removedFromDutySuccess: 'Mwalimu ameondolewa kwenye zamu.',
      addedToDutySuccess: 'Mwalimu ameongezwa kwenye zamu.',
      dutyEmptyTitle: 'Hakuna Mwalimu Kwenye Zamu',
      dutyEmptyDesc: 'Bonyeza "Weka kwenye Zamu" kuchagua mwalimu aliyesajiliwa.',
      emptyTitle: 'Hakuna Walimu Bado',
      emptyDesc: 'Sajili walimu ili kuwapangia madarasa, majukumu na zamu.',
      validationName: 'Jina kamili linahitajika (herufi 1–80).',
      validationShortCode: 'Kifupi cha mwalimu kinahitajika (herufi 1–12).',
      validationDutyDates: 'Tarehe ya kumaliza lazima iwe sawa au baada ya tarehe ya kuanza.',
      deleteConfirm: 'Una uhakika unataka kumfuta mwalimu huyu?',
    },
    subjectTeachers: {
      title: 'Walimu wa Masomo',
      subtitle: 'Orodha ya walimu, vifupi vyao, masomo wanayofundisha, simu na ajira.',
      addTeacher: 'Ongeza Mwalimu',
      editTeacher: 'Hariri Mwalimu',
      preserveNote: 'Kuhariri kutoka hapa kunahifadhi jukumu la sasa na aina ya ajira ya mwalimu.',
      emptyTitle: 'Hakuna Walimu wa Masomo Bado',
      emptyDesc: 'Ongeza mwalimu mpya kuanza kupanga masomo.',
      shortCode: 'Msimbo',
      subjects: 'Masomo',
      phone: 'Simu',
      employment: 'Ajira',
      currentRole: 'Jukumu la Sasa',
    },
    placeholders: {
      comingSoonLabel: 'Ipo Tayari kwa Awamu Inayofuata',
      phaseLabel: {
        B: 'Awamu B',
        C: 'Awamu C',
      },
      readyNote: 'Njia hii imeandaliwa kwenye muundo wa EMA (USSTS) ili moduli hii iongezwe moja kwa moja bila kubadilisha mpangilio wa programu.',
      returnDashboard: 'Rudi Dashibodi',
      descriptions: {
        attendance: {
          title: 'Mahudhurio',
          summary: 'Ufuatiliaji wa mahudhurio ya kila siku kwa darasa na mkondo.',
          plannedItems: ['Orodha ya mahudhurio ya kila siku (P/A/L)', 'Muhtasari wa asilimia kwa mwezi', 'Uhamishaji wa ripoti ya mahudhurio'],
        },
        timetable: {
          title: 'Ratiba ya Vipindi',
          summary: 'Upangaji wa vipindi vya masomo na walimu bila mgongano.',
          plannedItems: ['Ratiba kwa darasa na mkondo', 'Ratiba binafsi ya mwalimu', 'Kuchapisha ratiba ya PDF'],
        },
        exams: {
          title: 'Mitihani',
          summary: 'Uundaji wa vipindi vya mitihani ya muhula na majaribio.',
          plannedItems: ['Usajili wa mitihani ya kati na mwisho', 'Mpangilio wa alama na viwango vya ufaulu', 'Uteuzi wa masomo yanayohusika'],
        },
        results: {
          title: 'Matokeo',
          summary: 'Uingizaji wa alama, daraja na wastani wa wanafunzi.',
          plannedItems: ['Uingizaji wa alama kwa kundi au CSV', 'Hesabu ya Division / GPA kiotomatiki', 'Nafasi za wanafunzi darasani'],
        },
        'report-cards': {
          title: 'Ripoti za Wanafunzi',
          summary: 'Utoaji wa ripoti rasmi zenye nembo ya shule na maoni ya walimu.',
          plannedItems: ['Ripoti ya mwanafunzi mmoja na ya darasa zima', 'Nembo ya shule na saini ya Mkuu wa Shule', 'Maoni ya mwalimu wa darasa'],
        },
        'parent-sms': {
          title: 'SMS za Wazazi',
          summary: 'Kutuma matokeo na taarifa kwa wazazi kupitia API Key yako ya ndani.',
          plannedItems: ['Ujumbe wa matokeo kwa lugha ya Kiswahili/Kiingereza', 'Ujumbe wa mahudhurio na matangazo', 'Hutumia ufunguo uliohifadhiwa kwenye kifaa hiki pekee'],
        },
        'exam-budget': {
          title: 'Bajeti ya Mtihani',
          summary: 'Makadirio na upangaji wa gharama za maandalizi na uendeshaji wa mitihani.',
          plannedItems: ['Vifaa, karatasi na uchapishaji', 'Posho za majukumu ya mtihani', 'Muhtasari wa jumla ya bajeti'],
        },
        'exam-payments': {
          title: 'Malipo ya Mtihani',
          summary: 'Ufuatiliaji wa michango na malipo yanayohusiana na mitihani.',
          plannedItems: ['Rekodi za malipo kwa darasa na mwanafunzi', 'Salio linalodaiwa', 'Risiti na muhtasari wa fedha'],
        },
        'budget-letters': {
          title: 'Barua za Bajeti',
          summary: 'Kutengeneza barua rasmi za maombi ya bajeti zenye kichwa cha shule.',
          plannedItems: ['Barua zinazotumia jina na nembo ya shule', 'Jedwali la makadirio moja kwa moja', 'Tayari kuchapisha'],
        },
        'duty-letters': {
          title: 'Barua za Majukumu',
          summary: 'Kutengeneza barua rasmi za uteuzi wa majukumu kwa walimu.',
          plannedItems: ['Barua za Msimamizi, Mtungaji na Msahihishaji', 'Zinaunganishwa na orodha ya walimu', 'Tayari kuchapisha na kusaini'],
        },
      },
    },
  },
  EN: {
    app: {
      name: 'EMA (USSTS)',
      subtitle: 'School Management System',
      signOut: 'Sign Out',
      installApp: 'Install App',
      installIOS: 'Install on iOS',
      iosGuideTitle: 'Install EMA (USSTS) on iPhone / iPad',
      iosGuideStep1: 'Tap the Share button in the Safari toolbar.',
      iosGuideStep2: 'Scroll down and tap "Add to Home Screen".',
      offlineBanner: 'Offline Mode — Cached data is being used.',
      loading: 'Loading...',
      setupProfilePrompt: 'Complete school profile',
    },
    nav: {
      sectionCore: 'Core Management',
      sectionAcademics: 'Academics',
      sectionFinance: 'Portals, Budget & Letters',
      dashboard: 'Dashboard',
      students: 'Students',
      subjects: 'Subjects',
      teachers: 'Teachers & Duty',
      subjectTeachers: 'Subject Teachers',
      settings: 'Settings',
      attendance: 'Attendance',
      timetable: 'Timetable',
      exams: 'Enter Results',
      results: 'School Results',
      resultsAnalysis: 'School Results Analysis',
      reportCards: 'Report Cards',
      certificates: 'CERTIFICATE AWARDS',
      examTimetable: 'EXAM TIMETABLE GENERATOR',
      parentSms: 'Parent SMS',
      headPortal: 'Head of School',
      academicPortal: 'Academic Portal',
      examBudget: 'Exam Budget',
      examPayments: 'Exam Payments',
      budgetLetters: 'Budget Letters',
      dutyLetters: 'Assigned Duty Letters',
      phaseB: 'Phase B',
      phaseC: 'Phase C',
      menu: 'Menu',
      closeMenu: 'Close menu',
    },
    common: {
      save: 'Save',
      saving: 'Saving...',
      cancel: 'Cancel',
      close: 'Close',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      create: 'Create',
      search: 'Search...',
      filter: 'Filter',
      all: 'All',
      clearFilters: 'Clear filters',
      actions: 'Actions',
      confirm: 'Confirm',
      confirmDeleteTitle: 'Confirm Deletion',
      selectedCount: 'Selected',
      selectAll: 'Select all',
      none: 'None',
      optional: 'Optional',
      required: 'Required',
      noResults: 'No records match your search or filters.',
      year: 'Year',
      term: 'Term',
      level: 'Level',
      classLabel: 'Class',
      stream: 'Stream',
      phone: 'Phone',
      name: 'Name',
      code: 'Code',
      back: 'Back',
      downloadTemplate: 'Download CSV Template',
      importCsv: 'Import CSV',
      errorGeneric: 'An error occurred. Please try again.',
      savedSuccess: 'Saved successfully.',
      deletedSuccess: 'Deleted successfully.',
      updatedSuccess: 'Updated successfully.',
      createdSuccess: 'Created successfully.',
      offlineActionWarning: 'You are offline. Changes will sync when reconnected.',
    },
    levels: {
      PRIMARY: 'Primary School',
      O_LEVEL: 'Secondary (O-Level)',
      A_LEVEL: 'Secondary (A-Level)',
    },
    terms: {
      TERM_1: 'Term 1',
      TERM_2: 'Term 2',
    },
    genders: {
      M: 'Male (M)',
      F: 'Female (F)',
    },
    genderShort: {
      M: 'M',
      F: 'F',
    },
    employmentTypes: {
      PERMANENT: 'Permanent',
      CONTRACT: 'Contract',
    },
    roles: {
      CLASS_TEACHER: 'Class Teacher',
      SUBJECT_TEACHER: 'Subject Teacher',
      ACADEMIC: 'Academic Master',
      TEACHER_ON_DUTY: 'Teacher on Duty',
      DISCIPLINE: 'Discipline Master',
      COUNSELOR: 'Counselor',
      MAINTENANCE: 'Maintenance',
      ACCOUNTANT: 'Accountant',
      STOREKEEPER: 'Storekeeper',
      EXAM_CONSTRUCTOR: 'Exam Constructor',
      EXAM_SUPERVISOR: 'Exam Supervisor',
      EXAM_INVIGILATOR: 'Exam Invigilator',
      EXAM_MARKER: 'Exam Marker',
      LAB_TECHNICIAN: 'Lab Technician',
    },
    signIn: {
      heading: 'School administration, cleanly organized.',
      subheading: 'Manage classes, streams, students, subjects, teachers, and duty rosters in one bilingual Kiswahili & English workspace.',
      cta: 'Sign in with Google',
      signingIn: 'Signing in...',
      feature1Title: 'Classes & Stream Builder',
      feature1Desc: 'Set up preset or custom classes, A–Z streams, A-Level combinations, and united streams.',
      feature2Title: 'Student Registry',
      feature2Desc: 'Register, search, batch promote, and import students via CSV with validation.',
      feature3Title: 'Teachers & Duty Roster',
      feature3Desc: 'Track employment types (Permanent / Contract), 14 roles, and duplicate-free duty assignments.',
      securityNote: 'Google Sign-In only. Your school records sync securely to Firestore.',
      campusCaption: 'EMA (USSTS) · Built for Tanzanian primary and secondary schools',
      authError: 'Google sign-in failed. Please try again.',
    },
    dashboard: {
      welcome: 'Welcome back',
      defaultSchoolName: 'Your School',
      kpiClasses: 'Classes',
      kpiStudents: 'Students',
      kpiTeachers: 'Teachers',
      kpiSubjects: 'Subjects',
      quickActionsTitle: 'Quick Actions',
      quickActionsSubtitle: 'Jump directly into any core management module.',
      upcomingModulesTitle: 'Planned Modules (Phase C)',
      genderSplitTitle: 'Student Gender Split',
      staffSplitTitle: 'Teacher Employment',
      setupBannerTitle: 'Complete Your School Setup',
      setupBannerDesc: 'Add your school name, academic year, term, and classes to start registering students.',
      setupBannerCta: 'Open Settings',
      dutySummaryTitle: 'Teachers Currently on Duty',
      dutyEmpty: 'No teachers assigned to the duty roster yet.',
      manageDuty: 'Manage Roster',
    },
    settings: {
      title: 'Settings',
      subtitle: 'School profile, logo, class/stream builder, and local device settings.',
      profileSection: 'School Profile',
      schoolName: 'School Name',
      schoolNamePlaceholder: 'e.g. Mwanza Secondary School',
      schoolShortName: 'Short Name',
      schoolShortNamePlaceholder: 'e.g. MWZ SS',
      schoolLevel: 'School Level',
      region: 'Region',
      regionPlaceholder: 'e.g. Mwanza',
      academicYear: 'Academic Year',
      currentTerm: 'Current Term',
      language: 'App Language',
      saveProfile: 'Save School Profile',
      logoSection: 'Custom School Logo',
      logoHint: 'Uploaded images are resized automatically to max 200px (Base64 <= 245,000 chars) and saved to your school profile.',
      uploadLogo: 'Upload Logo',
      resetLogo: 'Reset Logo',
      logoSaved: 'School logo updated.',
      logoReset: 'School logo removed.',
      logoError: 'Unable to process image. Please select a smaller PNG or JPG file.',
      classBuilderSection: 'Class, Stream & Unite Builder',
      classBuilderSubtitle: 'Select preset classes or enter a custom name, then pick streams to register.',
      presetClassesLabel: 'Preset Classes',
      customClassName: 'Class Name',
      customClassPlaceholder: 'e.g. FORM ONE or STANDARD SEVEN',
      classLevelLabel: 'Class Level',
      streamGridLabel: 'Select Streams to Register',
      streamLettersLabel: 'Stream Letters (A–Z)',
      aLevelCombosLabel: 'A-Level Combinations',
      customStreamLabel: 'Add Custom Stream',
      customStreamPlaceholder: 'e.g. EAST, SCIENCE, HKL2',
      addCustomStream: 'Add Stream',
      uniteStreamsLabel: 'Unite Streams (e.g. A+B)',
      uniteStreamsHint: 'Pick 2 or more streams below to create a united stream group.',
      createUnitedStream: 'Unite Selected',
      selectedForUnite: 'Selected',
      savedUnitedLabel: 'United Streams',
      registerClassBtn: 'Register Class (No Stream)',
      registerClassWithStreams: 'Register Class & Streams',
      registeredClassesTitle: 'Registered Classes',
      registeredClassesEmpty: 'No classes registered yet. Use the builder above to create your first class.',
      noStream: 'No Stream',
      classTeacherOptional: 'Class Teacher (optional)',
      editClassTitle: 'Edit Class',
      deleteClassConfirm: 'Are you sure you want to delete this class?',
      classDeleteHasStudents: 'This class still has enrolled students. Move or remove them first.',
      streamExists: 'This stream already exists.',
      uniteNeedTwo: 'Select at least 2 streams to unite.',
      classCreatedCount: 'Classes registered:',
      localSmsSection: 'SMS Gateway Key (Local Browser Only)',
      localSmsHint: 'For security, third-party SMS API keys are stored strictly in this browser (localStorage) and are NEVER written to Firestore.',
      localSmsKeyLabel: 'SMS API Key',
      localSmsSenderLabel: 'Sender ID',
      localSmsSave: 'Save Locally',
      localSmsSaved: 'SMS settings saved to this browser.',
      localSmsClear: 'Clear',
      pwaSection: 'Installable App (PWA)',
      pwaHint: 'Install EMA (USSTS) on your home screen or desktop for faster access.',
      pwaAlreadyInstalled: 'App is already installed on this device.',
      validationSchoolName: 'School name is required (1–100 chars).',
      validationYear: 'Academic year must be between 2020 and 2050.',
      validationClassName: 'Class name is required (1–40 chars).',
    },
    students: {
      title: 'Students',
      subtitle: 'Registration, search, filtering, batch promotion, and CSV import.',
      addStudent: 'Register Student',
      editStudent: 'Edit Student',
      admissionNo: 'Admission No',
      fullName: 'Full Name',
      gender: 'Gender',
      classLabel: 'Class',
      stream: 'Stream',
      customStreamPlaceholder: 'Enter custom stream (optional)',
      parentPhone: 'Parent Phone',
      noClassesWarning: 'Please register at least one class in Settings before registering students.',
      goToSettings: 'Go to Settings',
      batchMove: 'Move / Promote',
      batchDelete: 'Delete Selected',
      batchMoveTitle: 'Move / Promote Students',
      batchMoveTarget: 'Target Class',
      batchMoveConfirm: 'Move Students',
      batchDeleteConfirm: 'Are you sure you want to delete the selected students?',
      batchMovedSuccess: 'Selected students moved successfully.',
      batchDeletedSuccess: 'Selected students deleted successfully.',
      emptyTitle: 'No Students Registered',
      emptyDesc: 'Register your first student or use CSV Import to upload a class list.',
      filterAllClasses: 'All Classes',
      filterAllStreams: 'All Streams',
      filterAllGenders: 'All Genders',
      csvTitle: 'Import Students from CSV',
      csvSubtitle: 'Upload a CSV file with columns: admissionNo, fullName, gender (M/F), className, stream, parentPhone.',
      csvColumnsHint: 'Supported headers: admissionNo, fullName, gender, className, stream, parentPhone',
      csvUploadBtn: 'Choose CSV File',
      csvTargetClass: 'Fallback Class (when className is missing/unmatched)',
      csvPreviewTitle: 'Import Preview',
      csvValidRows: 'Valid rows',
      csvSkippedRows: 'Skipped rows',
      csvImportNow: 'Import Students',
      csvImportSuccess: 'Students imported successfully.',
      csvNoValidRows: 'No valid rows found to import.',
      validationAdmission: 'Admission number is required (1–30 chars).',
      validationFullName: 'Full name is required (1–80 chars).',
      validationClass: 'Please select a registered class.',
      boysCount: 'Boys',
      girlsCount: 'Girls',
      totalCount: 'Total',
    },
    subjects: {
      title: 'Subjects',
      subtitle: 'Manage subject records by level and class.',
      addSubject: 'Add Subject',
      editSubject: 'Edit Subject',
      name: 'Subject Name',
      code: 'Code',
      level: 'Level',
      assignedClass: 'Class (Optional)',
      allClassesOption: 'All classes at this level',
      presetsTitle: 'Quick Preset Subjects',
      presetsHint: 'Click any preset below to add it quickly.',
      addPreset: 'Add',
      batchDelete: 'Delete Selected',
      batchDeleteConfirm: 'Are you sure you want to delete the selected subjects?',
      emptyTitle: 'No Subjects Added',
      emptyDesc: 'Add a subject manually or choose from the quick presets.',
      filterAllLevels: 'All Levels',
      filterAllClasses: 'All Classes',
      validationName: 'Subject name is required (1–60 chars).',
      validationCode: 'Subject code is required (1–12 chars).',
    },
    teachers: {
      title: 'Teachers & Duty Roster',
      subtitle: 'Manage staff, employment types, 14 roles, and duty assignments.',
      addTeacher: 'Register Teacher',
      editTeacher: 'Edit Teacher',
      fullName: 'Full Name',
      shortCode: 'Short Code',
      phone: 'Phone Number',
      subjectSummary: 'Subjects Taught',
      subjectSummaryPlaceholder: 'e.g. MATH, PHY',
      employmentType: 'Employment Type',
      role: 'Role',
      assignedClass: 'Assigned Class',
      noClassAssigned: 'No class assigned',
      dutyStartDate: 'Duty Start Date',
      dutyEndDate: 'Duty End Date',
      filterAllRoles: 'All Roles',
      filterAllEmployment: 'All Employment',
      tabDirectory: 'Teacher Directory',
      tabDutyRoster: 'Duty Roster',
      dutyTitle: 'Duty Roster',
      dutySubtitle: 'Picker strictly lists already-registered teachers not yet on duty.',
      addToDuty: 'Add to Duty Roster',
      pickTeacherTitle: 'Assign Teacher to Duty Roster',
      pickTeacherSubtitle: 'Only registered teachers not currently on duty are available.',
      noAvailableTeachers: 'All registered teachers are already on duty, or no teachers have been registered yet.',
      selectTeacher: 'Select Teacher',
      removeFromDuty: 'Remove from Duty',
      removeFromDutyConfirm: 'This will remove the teacher from the Duty Roster, reset their role to Subject Teacher, and clear duty dates without deleting the teacher.',
      removedFromDutySuccess: 'Teacher removed from Duty Roster.',
      addedToDutySuccess: 'Teacher added to Duty Roster.',
      dutyEmptyTitle: 'Duty Roster Is Empty',
      dutyEmptyDesc: 'Click "Add to Duty Roster" to assign a registered teacher.',
      emptyTitle: 'No Teachers Registered',
      emptyDesc: 'Register teachers to assign classes, roles, and duty schedules.',
      validationName: 'Full name is required (1–80 chars).',
      validationShortCode: 'Short code is required (1–12 chars).',
      validationDutyDates: 'End date must be on or after the start date.',
      deleteConfirm: 'Are you sure you want to delete this teacher?',
    },
    subjectTeachers: {
      title: 'Subject Teachers',
      subtitle: 'Quick view of registered teachers, short codes, subjects, phone, and employment.',
      addTeacher: 'Add Teacher',
      editTeacher: 'Edit Teacher',
      preserveNote: 'Editing from this view preserves the teacher’s existing role and employment type.',
      emptyTitle: 'No Teachers Registered',
      emptyDesc: 'Add your first teacher to get started.',
      shortCode: 'Code',
      subjects: 'Subjects',
      phone: 'Phone',
      employment: 'Employment',
      currentRole: 'Current Role',
    },
    placeholders: {
      comingSoonLabel: 'Scheduled for Next Phase',
      phaseLabel: {
        B: 'Phase B',
        C: 'Phase C',
      },
      readyNote: 'This route is wired into the EMA (USSTS) shell so the module can be implemented next without redesigning navigation.',
      returnDashboard: 'Back to Dashboard',
      descriptions: {
        attendance: {
          title: 'Attendance',
          summary: 'Daily class and stream attendance tracking.',
          plannedItems: ['Daily Present / Absent / Late roll call', 'Monthly percentage summaries', 'Exportable attendance sheets'],
        },
        timetable: {
          title: 'Timetable',
          summary: 'Conflict-free class and teacher lesson schedules.',
          plannedItems: ['Class & stream grid view', 'Individual teacher schedule', 'Printable timetable view'],
        },
        exams: {
          title: 'Exams',
          summary: 'Mid-term, terminal, and mock examination setup.',
          plannedItems: ['Exam session creation', 'Grading scales & pass thresholds', 'Subject assignment per exam'],
        },
        results: {
          title: 'Results',
          summary: 'Marks entry, grades, averages, and rankings.',
          plannedItems: ['Bulk & CSV marks entry', 'Automatic Division / GPA calculation', 'Class ranking lists'],
        },
        'report-cards': {
          title: 'Report Cards',
          summary: 'Official printable student report cards with school logo.',
          plannedItems: ['Individual and whole-class report cards', 'Custom school logo and signatures', 'Class teacher remarks'],
        },
        'parent-sms': {
          title: 'Parent SMS',
          summary: 'Send results and announcements using your local SMS API key.',
          plannedItems: ['Bilingual Kiswahili / English templates', 'Attendance & exam alerts', 'Uses API key saved locally in this browser'],
        },
        'exam-budget': {
          title: 'Exam Budget',
          summary: 'Estimate and organize examination preparation costs.',
          plannedItems: ['Stationery, printing, and logistics', 'Staff duty allowances', 'Total budget rollups'],
        },
        'exam-payments': {
          title: 'Exam Payments',
          summary: 'Track student exam contributions and fee balances.',
          plannedItems: ['Payments by class and student', 'Outstanding balances', 'Payment summaries'],
        },
        'budget-letters': {
          title: 'Budget Letters',
          summary: 'Generate formal school budget request letters.',
          plannedItems: ['School header & logo integration', 'Auto-filled cost breakdown tables', 'Print-ready formatting'],
        },
        'duty-letters': {
          title: 'Assigned Duty Letters',
          summary: 'Generate official duty assignment letters for staff.',
          plannedItems: ['Constructor, supervisor, and marker letters', 'Pulled from registered teachers', 'Print & signature ready'],
        },
      },
    },
  },
};
