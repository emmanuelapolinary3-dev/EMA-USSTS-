import type { Language, PaperOption, InvigilationRoleStatus, DutyLetterStatus } from '../types/models';

export interface PhaseCTranslations {
  headPortal: {
    title: string;
    subtitle: string;
    kpiClasses: string;
    kpiStudents: string;
    kpiTeachers: string;
    kpiPublishedExams: string;
    kpiAttendanceToday: string;
    kpiSmsSent: string;
    quickProfileTitle: string;
    quickProfileSaved: string;
    examsControlTitle: string;
    noExams: string;
    publish: string;
    unpublish: string;
    shortcutsTitle: string;
    latestBudgetLabel: string;
    noBudgetYet: string;
    draftLettersLabel: string;
    issuedLettersLabel: string;
  };
  academicPortal: {
    title: string;
    subtitle: string;
    kpiSubjects: string;
    kpiTeachers: string;
    kpiTimetableSlots: string;
    kpiExams: string;
    kpiBudgets: string;
    kpiDutyLetters: string;
    timetableCoverageTitle: string;
    timetableCoverageDesc: string;
    openTimetable: string;
    openExamBudget: string;
    openDutyLetters: string;
    openBudgetLetters: string;
    openResults: string;
    openExams: string;
    recentExamsTitle: string;
    recentBudgetsTitle: string;
    noRecentExams: string;
    noRecentBudgets: string;
    slotsConfigured: string;
  };
  budget: {
    title: string;
    subtitle: string;
    newBudget: string;
    editBudget: string;
    deleteBudgetConfirm: string;
    emptyTitle: string;
    emptyDesc: string;
    examTitle: string;
    examTitlePlaceholder: string;
    selectClass: string;
    schoolLevel: string;
    grandTotal: string;
    printReport: string;
    openPayments: string;
    sectionPrep: string;
    sectionProduction: string;
    sectionCompilation: string;
    sectionMarking: string;
    sectionInvigilation: string;
    sectionLab: string;
    addPrepRow: string;
    addMarkingRow: string;
    addInvigRow: string;
    subject: string;
    teacher: string;
    phone: string;
    paperOption: string;
    paperLabels: Record<PaperOption, string>;
    markingSchemes: string;
    unitCost: string;
    total: string;
    approx: string;
    copiesCount: string;
    studentsCount: string;
    scriptsCount: string;
    roleStatus: string;
    roleStatusLabels: Record<InvigilationRoleStatus, string>;
    cost: string;
    labTechnician: string;
    labPracticalCost: string;
    subtotal: string;
    validationTitle: string;
    validationClass: string;
    saveBudget: string;
    noItems: string;
    budgetSummaryTitle: string;
    signaturePrepared: string;
    signatureApproved: string;
    dateLabel: string;
  };
  payments: {
    title: string;
    subtitle: string;
    selectBudget: string;
    noBudgetTitle: string;
    noBudgetDesc: string;
    printVoucher: string;
    saveOverrides: string;
    savedSuccess: string;
    overrideActive: string;
    useOverride: string;
    defaultAmount: string;
    payQty: string;
    payUnitCost: string;
    payAmount: string;
    addPayee: string;
    addExtraMarker: string;
    detailLabel: string;
    signatureCol: string;
    sectionSetting: string;
    sectionProduction: string;
    sectionCompilation: string;
    sectionMarking: string;
    sectionExtraMarkers: string;
    sectionInvigilation: string;
    sectionLab: string;
    totalPayable: string;
    noPayees: string;
    voucherTitle: string;
    preparedBy: string;
    approvedBy: string;
    paidBy: string;
    payeeNameCol: string;
    roleDetailCol: string;
    phoneCol: string;
    amountCol: string;
  };
  budgetLetters: {
    title: string;
    subtitle: string;
    selectBudget: string;
    selectSection: string;
    sectionAll: string;
    sectionPrep: string;
    sectionProduction: string;
    sectionCompilation: string;
    sectionMarking: string;
    sectionInvigilation: string;
    sectionLab: string;
    poBoxLabel: string;
    locationLabel: string;
    signerNameLabel: string;
    signerTitleLabel: string;
    letterDateLabel: string;
    printLetter: string;
    noBudgetTitle: string;
    noBudgetDesc: string;
    senderOffice: string;
    recipientTitle: string;
    salutation: string;
    rePrefix: string;
    reBodyAll: string;
    reBodySection: string;
    para2: string;
    para3: string;
    para4: string;
    para5: string;
    closing: string;
    defaultSignerTitle: string;
  };
  dutyLetters: {
    title: string;
    subtitle: string;
    newLetter: string;
    editLetter: string;
    deleteConfirm: string;
    batchDelete: string;
    batchDeleteConfirm: string;
    filterAllRoles: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDesc: string;
    rolePaySettingsTitle: string;
    rolePaySettingsDesc: string;
    relevantBudgetLabel: string;
    autoLatestBudget: string;
    paidLabel: string;
    unpaidLabel: string;
    rateLabel: string;
    noRateFound: string;
    teacherSelect: string;
    manualTeacher: string;
    teacherName: string;
    teacherPhone: string;
    roleLabel: string;
    referenceNo: string;
    effectiveDate: string;
    termOrPeriod: string;
    dutiesText: string;
    signedByTitle: string;
    signedByName: string;
    defaultSignedByTitle: string;
    statusLabel: string;
    statusLabels: Record<DutyLetterStatus, string>;
    preview: string;
    printLetter: string;
    validationTeacher: string;
    validationDuties: string;
    validationDate: string;
    // Formal A4 letter content (strictly single-language!)
    letterRefPrefix: string;
    letterDatePrefix: string;
    letterToPrefix: string;
    letterDearPrefix: string;
    letterSubjectPrefix: string;
    letterOpening: string;
    letterDutiesHeading: string;
    letterEffectiveLabel: string;
    letterPeriodLabel: string;
    letterPhoneDirectiveTitle: string;
    letterPhoneDirectiveBody: string;
    letterPaymentHeading: string;
    letterPaymentBody: string;
    letterPaymentBodyNoBudget: string;
    letterClosingPara: string;
    letterSignOff: string;
    letterCopiedTo: string;
    copyAcademicOffice: string;
    copyStaffFile: string;
    colTeacher: string;
    colRole: string;
    colDate: string;
    colPayment: string;
    colStatus: string;
    colActions: string;
    settingsSaved: string;
    markIssued: string;
    markDraft: string;
    batchDeletedSuccess: string;
    loadDefaultDuties: string;
  };
}

export const PHASE_C_TRANSLATIONS: Record<Language, PhaseCTranslations> = {
  SW: {
    headPortal: {
      title: 'Lango la Mkuu wa Shule',
      subtitle: 'Muhtasari wa shule, udhibiti wa mitihani na ufikiaji wa haraka.',
      kpiClasses: 'Madarasa',
      kpiStudents: 'Wanafunzi',
      kpiTeachers: 'Walimu',
      kpiPublishedExams: 'Mitihani Iliyochapishwa',
      kpiAttendanceToday: 'Mahudhurio Leo',
      kpiSmsSent: 'SMS Zilizotumwa',
      quickProfileTitle: 'Sasisha Taarifa Fupi za Shule',
      quickProfileSaved: 'Taarifa za shule zimesasishwa.',
      examsControlTitle: 'Udhibiti wa Uchapishaji wa Mitihani',
      noExams: 'Hakuna mitihani iliyoundwa bado.',
      publish: 'Chapisha',
      unpublish: 'Fanya Rasimu',
      shortcutsTitle: 'Njia za Mkato za Moduli',
      latestBudgetLabel: 'Bajeti ya Hivi Karibuni',
      noBudgetYet: 'Hakuna bajeti bado',
      draftLettersLabel: 'Barua (Rasimu)',
      issuedLettersLabel: 'Barua Zilizotolewa',
    },
    academicPortal: {
      title: 'Lango la Taaluma',
      subtitle: 'Usimamizi wa masomo, ratiba, mitihani, bajeti na barua za majukumu.',
      kpiSubjects: 'Masomo',
      kpiTeachers: 'Walimu',
      kpiTimetableSlots: 'Vipindi vya Ratiba',
      kpiExams: 'Mitihani',
      kpiBudgets: 'Bajeti za Mitihani',
      kpiDutyLetters: 'Barua za Majukumu',
      timetableCoverageTitle: 'Hali ya Ratiba ya Vipindi',
      timetableCoverageDesc: 'Madarasa yaliyo na vipindi vilivyopangwa kwenye ratiba ya wiki.',
      openTimetable: 'Fungua Ratiba',
      openExamBudget: 'Bajeti ya Mtihani',
      openDutyLetters: 'Barua za Majukumu',
      openBudgetLetters: 'Barua za Bajeti',
      openResults: 'Matokeo ya Shule',
      openExams: 'Ingiza Matokeo',
      recentExamsTitle: 'Mitihani ya Hivi Karibuni',
      recentBudgetsTitle: 'Bajeti za Mitihani',
      noRecentExams: 'Hakuna mitihani bado.',
      noRecentBudgets: 'Hakuna bajeti za mitihani bado.',
      slotsConfigured: 'vipindi',
    },
    budget: {
      title: 'Bajeti ya Mtihani',
      subtitle: 'Makadirio ya maandalizi, uchapaji, mkusanyiko, usahihishaji, usimamizi na maabara.',
      newBudget: 'Bajeti Mpya',
      editBudget: 'Hariri Bajeti',
      deleteBudgetConfirm: 'Una uhakika unataka kufuta bajeti hii ya mtihani?',
      emptyTitle: 'Hakuna Bajeti za Mitihani Bado',
      emptyDesc: 'Unda bajeti ya mtihani kuhesabu gharama za uendeshaji na kutoa fomu za malipo na barua.',
      examTitle: 'Jina la Mtihani',
      examTitlePlaceholder: 'Mf. Mtihani wa Nusu Muhula - Kidato cha 4',
      selectClass: 'Darasa',
      schoolLevel: 'Ngazi ya Shule',
      grandTotal: 'Jumla Kuu',
      printReport: 'Chapisha A4',
      openPayments: 'Fungua Malipo',
      sectionPrep: '1. Maandalizi / Utungaji wa Mitihani',
      sectionProduction: '2. Uzalishaji / Uchapaji (Printing)',
      sectionCompilation: '3. Ukusanyaji / Mkusanyiko (Compilation)',
      sectionMarking: '4. Usahihishaji wa Karatasi (Marking)',
      sectionInvigilation: '5. Usimamizi na Ulinzi wa Mitihani',
      sectionLab: '6. Maabara / Vitendo (Lab Practicals)',
      addPrepRow: 'Ongeza Somo',
      addMarkingRow: 'Ongeza Usahihishaji',
      addInvigRow: 'Ongeza Msimamizi/Mlinzi',
      subject: 'Somo',
      teacher: 'Mwalimu',
      phone: 'Simu',
      paperOption: 'Karatasi',
      paperLabels: {
        PAPER_1: 'Karatasi 1',
        PAPER_2: 'Karatasi 2',
        BOTH: 'Zote (1 & 2)',
      },
      markingSchemes: 'Mwongozo / Idadi',
      unitCost: 'Gharama kwa Kimoja (TZS)',
      total: 'Jumla (TZS)',
      approx: 'Makadirio (≈ TZS)',
      copiesCount: 'Idadi ya Nakala',
      studentsCount: 'Idadi ya Wanafunzi',
      scriptsCount: 'Idadi ya Skripti',
      roleStatus: 'Wadhifa',
      roleStatusLabels: {
        Supervisor: 'Msimamizi',
        Invigilator: 'Mlinzi wa Chumba',
      },
      cost: 'Gharama (TZS)',
      labTechnician: 'Mtaalamu wa Maabara',
      labPracticalCost: 'Gharama ya Maabara / Vitendo (TZS)',
      subtotal: 'Jumla Ndogo',
      validationTitle: 'Weka jina la mtihani (herufi 1–80).',
      validationClass: 'Chagua darasa lililosajiliwa.',
      saveBudget: 'Hifadhi Bajeti',
      noItems: 'Hakuna kipengele kilichoongezwa.',
      budgetSummaryTitle: 'Muhtasari wa Bajeti ya Mtihani',
      signaturePrepared: 'Imeandaliwa na (Mwalimu wa Taaluma)',
      signatureApproved: 'Imeidhinishwa na (Mkuu wa Shule)',
      dateLabel: 'Tarehe',
    },
    payments: {
      title: 'Malipo ya Mtihani',
      subtitle: 'Orodha ya walipwaji, marekebisho ya malipo na fomu ya kusaini (A4).',
      selectBudget: 'Chagua Bajeti ya Mtihani',
      noBudgetTitle: 'Hakuna Bajeti Iliyopatikana',
      noBudgetDesc: 'Tafadhali unda bajeti ya mtihani kwanza kwenye moduli ya Bajeti ya Mtihani.',
      printVoucher: 'Chapisha Fomu ya Malipo',
      saveOverrides: 'Hifadhi Marekebisho ya Malipo',
      savedSuccess: 'Malipo ya bajeti yamesasishwa kikamilifu.',
      overrideActive: 'Marekebisho',
      useOverride: 'Badilisha Kiasi',
      defaultAmount: 'Kawaida',
      payQty: 'Idadi',
      payUnitCost: 'Bei',
      payAmount: 'Kiasi cha Kulipa (TZS)',
      addPayee: 'Ongeza Mlipwaji',
      addExtraMarker: 'Ongeza Msahihishaji wa Ziada',
      detailLabel: 'Maelezo',
      signatureCol: 'Sahihi',
      sectionSetting: 'Utungaji / Maandalizi',
      sectionProduction: 'Uzalishaji / Uchapaji',
      sectionCompilation: 'Ukusanyaji wa Matokeo',
      sectionMarking: 'Usahihishaji',
      sectionExtraMarkers: 'Wasahihishaji wa Ziada',
      sectionInvigilation: 'Usimamizi na Ulinzi',
      sectionLab: 'Maabara / Vitendo',
      totalPayable: 'Jumla ya Malipo',
      noPayees: 'Hakuna mlipwaji aliyeongezwa kwenye sehemu hii.',
      voucherTitle: 'HATI YA MALIPO NA SAINI ZA MTIHANI',
      preparedBy: 'Imeandaliwa na',
      approvedBy: 'Imeidhinishwa na',
      paidBy: 'Imelipwa na (Mhasibu)',
      payeeNameCol: 'Jina la Mlipwaji',
      roleDetailCol: 'Jukumu / Maelezo',
      phoneCol: 'Namba ya Simu',
      amountCol: 'Kiasi (TZS)',
    },
    budgetLetters: {
      title: 'Barua za Maombi ya Fedha',
      subtitle: 'Tengeneza barua rasmi za maombi ya bajeti tayari kuchapisha (A4).',
      selectBudget: 'Chagua Bajeti ya Mtihani',
      selectSection: 'Sehemu ya Barua',
      sectionAll: 'Bajeti Nzima ya Mtihani',
      sectionPrep: 'Maandalizi / Utungaji Pekee',
      sectionProduction: 'Uzalishaji / Uchapaji Pekee',
      sectionCompilation: 'Ukusanyaji wa Matokeo Pekee',
      sectionMarking: 'Usahihishaji Pekee',
      sectionInvigilation: 'Usimamizi na Ulinzi Pekee',
      sectionLab: 'Maabara / Vitendo Pekee',
      poBoxLabel: 'S.L.P.',
      locationLabel: 'Mji / Wilaya',
      signerNameLabel: 'Jina la Anayesaini',
      signerTitleLabel: 'Cheo cha Anayesaini',
      letterDateLabel: 'Tarehe ya Barua',
      printLetter: 'Chapisha / PDF',
      noBudgetTitle: 'Hakuna Bajeti Bado',
      noBudgetDesc: 'Unda bajeti ya mtihani kwanza ili kuzalisha barua za maombi ya fedha.',
      senderOffice: 'OFISI YA TAALUMA',
      recipientTitle: 'MKUU WA SHULE',
      salutation: 'NDUGU,',
      rePrefix: 'YAH:',
      reBodyAll: 'OMBI LA TZS {TOTAL} KWA AJILI YA MAKADIRIO YA GHARAMA NA UENDESHAJI WA {TITLE}',
      reBodySection: 'OMBI LA TZS {TOTAL} KWA AJILI YA {SECTION} — {TITLE}',
      para2:
        'Rejea kichwa cha habari hapo juu. Ofisi ya Taaluma inaomba kwa heshima kuidhinishiwa kiasi cha TZS {TOTAL} kwa ajili ya makadirio ya gharama na ugawaji wa fedha za {SCOPE}. Gharama hizi zinahusisha mahitaji muhimu yaliyoainishwa kwenye jedwali la bajeti lililoambatanishwa.',
      para3:
        'Fedha hizi ni muhimu sana katika kuhakikisha mtihani unafanyika kwa ufanisi, usalama, uwazi na mpangilio mzuri ikiwa ni pamoja na maandalizi ya vifaa, uchapaji, usimamizi na usahihishaji kwa wakati.',
      para4:
        'Tunaomba mwongozo wako, idhini na upatikanaji wa fedha hizi mapema iwezekanavyo ili shughuli zote za maandalizi zitekelezwe bila kuchelewa.',
      para5:
        'Tunakushukuru sana kwa uongozi wako imara, ushirikiano na msaada wako wa kila wakati katika kuinua kiwango cha taaluma shuleni kwetu.',
      closing: 'Wako mtiifu,',
      defaultSignerTitle: 'MWALIMU WA TAALUMA',
    },
    dutyLetters: {
      title: 'Barua za Majukumu',
      subtitle: 'Tengeneza barua rasmi za uteuzi wa majukumu kwa walimu.',
      newLetter: 'Barua Mpya',
      editLetter: 'Hariri Barua',
      deleteConfirm: 'Una uhakika unataka kufuta barua hii ya jukumu?',
      batchDelete: 'Futa Zilizochaguliwa',
      batchDeleteConfirm: 'Una uhakika unataka kufuta barua zote zilizochaguliwa?',
      filterAllRoles: 'Majukumu Yote',
      searchPlaceholder: 'Tafuta mwalimu, kumbukumbu au jukumu...',
      emptyTitle: 'Hakuna Barua za Majukumu Bado',
      emptyDesc: 'Unda barua rasmi ya uteuzi kwa mwalimu aliyesajiliwa.',
      rolePaySettingsTitle: 'Mipangilio ya Malipo kwa Kila Jukumu',
      rolePaySettingsDesc:
        'Washa au zima malipo kwa kila moja ya majukumu 14. Inapowashwa, barua itaonyesha maelezo ya maandishi pekee (bila jedwali la bajeti) ya stahiki ya mtu mmoja kutoka kwenye bajeti iliyochaguliwa.',
      relevantBudgetLabel: 'Bajeti ya Mtihani Inayohusika',
      autoLatestBudget: 'Otomatiki (Bajeti ya hivi karibuni)',
      paidLabel: 'Malipo',
      unpaidLabel: 'Bila Malipo',
      rateLabel: 'Kiwango cha mtu 1',
      noRateFound: 'Hakuna kiwango kwenye bajeti hii',
      teacherSelect: 'Chagua Mwalimu Aliyesajiliwa',
      manualTeacher: 'Andika jina mwenyewe',
      teacherName: 'Jina Kamili la Mwalimu',
      teacherPhone: 'Simu ya Mwalimu',
      roleLabel: 'Jukumu / Wadhifa',
      referenceNo: 'Namba ya Kumbukumbu',
      effectiveDate: 'Tarehe ya Kuanza / Barua',
      termOrPeriod: 'Muhula / Kipindi (Hiari)',
      dutiesText: 'Maelezo ya Majukumu',
      signedByTitle: 'Cheo cha Anayesaini',
      signedByName: 'Jina la Anayesaini',
      defaultSignedByTitle: 'Mkuu wa Shule',
      statusLabel: 'Hali',
      statusLabels: {
        DRAFT: 'Rasimu',
        ISSUED: 'Imetolewa',
      },
      preview: 'Hakiki',
      printLetter: 'Chapisha A4',
      validationTeacher: 'Jina la mwalimu linahitajika (herufi 1–80).',
      validationDuties: 'Maelezo ya majukumu yanahitajika (herufi 1–2000).',
      validationDate: 'Chagua tarehe sahihi.',
      letterRefPrefix: 'KUMB. NA.',
      letterDatePrefix: 'Tarehe:',
      letterToPrefix: 'Kwa:',
      letterDearPrefix: 'Ndugu',
      letterSubjectPrefix: 'YAH: UTEUZI WA JUKUMU LA',
      letterOpening:
        'Ninapenda kukujulisha rasmi kuwa uongozi wa shule umekuteua kutekeleza jukumu la {ROLE} kama ilivyoainishwa katika barua hii.',
      letterDutiesHeading: 'Majukumu Yako ya Msingi',
      letterEffectiveLabel: 'Tarehe ya Kuanza',
      letterPeriodLabel: 'Kipindi / Muhula',
      letterPhoneDirectiveTitle: 'AGIZO LA LAZIMA LA USALAMA WA MTIHANI',
      letterPhoneDirectiveBody:
        'Wasimamizi wote na walinzi wote wa vyumba vya mtihani wanapaswa kukabidhi na kuacha simu zao za mkononi katika Ofisi ya Taaluma kabla ya kila kipindi cha mtihani kuanza. Ni marufuku kabisa kuingia na simu ya mkononi ndani ya chumba cha mtihani hadi karatasi zote za majibu zitakapokusanywa na kukabidhiwa rasmi.',
      letterPaymentHeading: 'Maelezo ya Malipo / Stahiki',
      letterPaymentBody:
        'Kwa kutekeleza jukumu hili katika {BUDGET}, utastahili malipo ya {AMOUNT} kulingana na taratibu za fedha na idhini ya uongozi wa shule.',
      letterPaymentBodyNoBudget:
        'Jukumu hili linaambatana na stahiki ya malipo kulingana na bajeti ya mtihani itakayoidhinishwa na uongozi wa shule.',
      letterClosingPara:
        'Tafadhali tekeleza majukumu haya kwa uaminifu, weledi na kwa kuzingatia taratibu zote za shule. Tunakutakia utekelezaji mwema.',
      letterSignOff: 'Wako katika kazi,',
      letterCopiedTo: 'Nakala:',
      copyAcademicOffice: 'Ofisi ya Taaluma',
      copyStaffFile: 'Jalada la Mwalimu',
      colTeacher: 'Mwalimu',
      colRole: 'Jukumu',
      colDate: 'Tarehe',
      colPayment: 'Malipo',
      colStatus: 'Hali',
      colActions: 'Vitendo',
      settingsSaved: 'Mipangilio ya malipo ya majukumu imehifadhiwa.',
      markIssued: 'Toa Barua',
      markDraft: 'Rudisha Rasimu',
      batchDeletedSuccess: 'Barua zilizochaguliwa zimefutwa.',
      loadDefaultDuties: 'Weka maelezo ya kawaida',
    },
  },
  EN: {
    headPortal: {
      title: 'Head of School Portal',
      subtitle: 'School overview, examination publishing control, and module shortcuts.',
      kpiClasses: 'Classes',
      kpiStudents: 'Students',
      kpiTeachers: 'Teachers',
      kpiPublishedExams: 'Published Exams',
      kpiAttendanceToday: 'Attendance Today',
      kpiSmsSent: 'SMS Sent',
      quickProfileTitle: 'Quick School Profile Update',
      quickProfileSaved: 'School profile updated.',
      examsControlTitle: 'Exam Publishing Control',
      noExams: 'No exams created yet.',
      publish: 'Publish',
      unpublish: 'Set Draft',
      shortcutsTitle: 'Module Shortcuts',
      latestBudgetLabel: 'Latest Exam Budget',
      noBudgetYet: 'No budget created yet',
      draftLettersLabel: 'Draft Letters',
      issuedLettersLabel: 'Issued Letters',
    },
    academicPortal: {
      title: 'Academic Portal',
      subtitle: 'Overview of subjects, staff, timetable coverage, exams, budgets, and letters.',
      kpiSubjects: 'Subjects',
      kpiTeachers: 'Teachers',
      kpiTimetableSlots: 'Timetable Slots',
      kpiExams: 'Exams',
      kpiBudgets: 'Exam Budgets',
      kpiDutyLetters: 'Duty Letters',
      timetableCoverageTitle: 'Timetable Coverage',
      timetableCoverageDesc: 'Classes with scheduled weekly lesson slots.',
      openTimetable: 'Open Timetable',
      openExamBudget: 'Exam Budget',
      openDutyLetters: 'Duty Letters',
      openBudgetLetters: 'Budget Letters',
      openResults: 'School Results',
      openExams: 'Enter Results',
      recentExamsTitle: 'Recent Exams',
      recentBudgetsTitle: 'Exam Budgets',
      noRecentExams: 'No exams yet.',
      noRecentBudgets: 'No exam budgets yet.',
      slotsConfigured: 'slots',
    },
    budget: {
      title: 'Exam Budget',
      subtitle: 'Plan setting, production, compilation, marking, invigilation, and lab costs.',
      newBudget: 'New Budget',
      editBudget: 'Edit Budget',
      deleteBudgetConfirm: 'Are you sure you want to delete this exam budget?',
      emptyTitle: 'No Exam Budgets Yet',
      emptyDesc: 'Create an operating exam budget to compute totals, payment sheets, and request letters.',
      examTitle: 'Exam Title',
      examTitlePlaceholder: 'e.g. Mid-Term Examination - Form Four',
      selectClass: 'Class',
      schoolLevel: 'School Level',
      grandTotal: 'Grand Total',
      printReport: 'Print A4',
      openPayments: 'Open Payments',
      sectionPrep: '1. Preparation / Setting',
      sectionProduction: '2. Production / Printing',
      sectionCompilation: '3. Compilation',
      sectionMarking: '4. Marking',
      sectionInvigilation: '5. Invigilation & Supervision',
      sectionLab: '6. Lab Practicals',
      addPrepRow: 'Add Subject',
      addMarkingRow: 'Add Marking Item',
      addInvigRow: 'Add Supervisor / Invigilator',
      subject: 'Subject',
      teacher: 'Teacher',
      phone: 'Phone',
      paperOption: 'Paper',
      paperLabels: {
        PAPER_1: 'Paper 1',
        PAPER_2: 'Paper 2',
        BOTH: 'Both (1 & 2)',
      },
      markingSchemes: 'Schemes / Qty',
      unitCost: 'Unit Cost (TZS)',
      total: 'Total (TZS)',
      approx: 'Approx (≈ TZS)',
      copiesCount: 'Copies Count',
      studentsCount: 'Students Count',
      scriptsCount: 'Scripts Count',
      roleStatus: 'Role Status',
      roleStatusLabels: {
        Supervisor: 'Supervisor',
        Invigilator: 'Invigilator',
      },
      cost: 'Cost (TZS)',
      labTechnician: 'Lab Technician',
      labPracticalCost: 'Lab Practical Cost (TZS)',
      subtotal: 'Subtotal',
      validationTitle: 'Exam title is required (1–80 chars).',
      validationClass: 'Please select a registered class.',
      saveBudget: 'Save Budget',
      noItems: 'No items added.',
      budgetSummaryTitle: 'Examination Operating Budget Summary',
      signaturePrepared: 'Prepared by (Academic Master)',
      signatureApproved: 'Approved by (Head of School)',
      dateLabel: 'Date',
    },
    payments: {
      title: 'Exam Payments',
      subtitle: 'Manage payees, payment overrides, and print A4 sign-off vouchers.',
      selectBudget: 'Select Exam Budget',
      noBudgetTitle: 'No Exam Budget Available',
      noBudgetDesc: 'Please create an exam budget first in the Exam Budget module.',
      printVoucher: 'Print Payment Sheet',
      saveOverrides: 'Save Payment Changes',
      savedSuccess: 'Exam payments saved successfully.',
      overrideActive: 'Override',
      useOverride: 'Override Amount',
      defaultAmount: 'Default',
      payQty: 'Qty',
      payUnitCost: 'Unit Cost',
      payAmount: 'Pay Amount (TZS)',
      addPayee: 'Add Payee',
      addExtraMarker: 'Add Extra Marker',
      detailLabel: 'Detail / Role',
      signatureCol: 'Signature',
      sectionSetting: 'Preparation / Setting',
      sectionProduction: 'Production / Printing',
      sectionCompilation: 'Compilation',
      sectionMarking: 'Marking',
      sectionExtraMarkers: 'Extra Markers',
      sectionInvigilation: 'Invigilation & Supervision',
      sectionLab: 'Lab Practicals',
      totalPayable: 'Total Payable',
      noPayees: 'No payees listed in this section.',
      voucherTitle: 'EXAMINATION PAYMENT & SIGN-OFF VOUCHER',
      preparedBy: 'Prepared By',
      approvedBy: 'Approved By',
      paidBy: 'Paid By (Accountant)',
      payeeNameCol: 'Payee Name',
      roleDetailCol: 'Role / Detail',
      phoneCol: 'Phone',
      amountCol: 'Amount (TZS)',
    },
    budgetLetters: {
      title: 'Budget Letters',
      subtitle: 'Generate formal printable A4 financial request letters.',
      selectBudget: 'Select Exam Budget',
      selectSection: 'Letter Scope',
      sectionAll: 'Entire Exam Budget',
      sectionPrep: 'Preparation / Setting Only',
      sectionProduction: 'Production / Printing Only',
      sectionCompilation: 'Compilation Only',
      sectionMarking: 'Marking Only',
      sectionInvigilation: 'Invigilation & Supervision Only',
      sectionLab: 'Lab Practicals Only',
      poBoxLabel: 'P.O. Box',
      locationLabel: 'Location',
      signerNameLabel: 'Signer Name',
      signerTitleLabel: 'Signer Title',
      letterDateLabel: 'Letter Date',
      printLetter: 'Print / PDF',
      noBudgetTitle: 'No Budget Created Yet',
      noBudgetDesc: 'Create an exam budget first to generate formal request letters.',
      senderOffice: 'ACADEMIC OFFICE',
      recipientTitle: 'THE HEAD OF SCHOOL',
      salutation: 'DEAR SIR,',
      rePrefix: 'RE:',
      reBodyAll: 'REQUEST {TOTAL} COST ESTIMATES AND FINANCIAL ALLOCATION FOR {TITLE}',
      reBodySection: 'REQUEST {TOTAL} COST ESTIMATES AND FINANCIAL ALLOCATION FOR {SECTION} — {TITLE}',
      para2:
        'Please refer to the subject heading above. The Academic Office formally requests financial allocation and approval of {TOTAL} covering the cost estimates and detailed breakdown for {SCOPE}.',
      para3:
        'This funding is essential to ensure seamless, secure, and well-coordinated examination logistics, including timely preparation of materials, printing, supervision, invigilation, and script processing.',
      para4:
        'We kindly request your guidance, approval, and release of the stated funds at your earliest convenience so that all examination preparations proceed smoothly and without delay.',
      para5:
        'Thank you for your continued leadership, dedication, and steadfast support toward academic excellence at our school.',
      closing: 'Yours faithfully,',
      defaultSignerTitle: 'ACADEMIC MASTER',
    },
    dutyLetters: {
      title: 'Assigned Duty Letters',
      subtitle: 'Issue and print official duty assignment letters for registered teachers.',
      newLetter: 'New Duty Letter',
      editLetter: 'Edit Duty Letter',
      deleteConfirm: 'Are you sure you want to delete this duty letter?',
      batchDelete: 'Delete Selected',
      batchDeleteConfirm: 'Are you sure you want to delete all selected duty letters?',
      filterAllRoles: 'All Roles',
      searchPlaceholder: 'Search teacher, reference, or role...',
      emptyTitle: 'No Duty Letters Yet',
      emptyDesc: 'Create an official duty assignment letter for a registered teacher.',
      rolePaySettingsTitle: 'Payment Setting per Role',
      rolePaySettingsDesc:
        'Toggle Paid / Unpaid for every one of the 14 roles. When ON, the letter includes only a prose payment statement for the single person’s entitlement pulled from the selected exam budget (never a budget table).',
      relevantBudgetLabel: 'Relevant Exam Budget',
      autoLatestBudget: 'Auto (Latest Budget)',
      paidLabel: 'Paid',
      unpaidLabel: 'Unpaid',
      rateLabel: 'Single-person rate',
      noRateFound: 'No rate in selected budget',
      teacherSelect: 'Select Registered Teacher',
      manualTeacher: 'Enter manually',
      teacherName: 'Teacher Full Name',
      teacherPhone: 'Teacher Phone',
      roleLabel: 'Assigned Role',
      referenceNo: 'Reference No',
      effectiveDate: 'Effective / Letter Date',
      termOrPeriod: 'Term / Period (Optional)',
      dutiesText: 'Duties & Responsibilities',
      signedByTitle: 'Signed By Title',
      signedByName: 'Signed By Name',
      defaultSignedByTitle: 'Head of School',
      statusLabel: 'Status',
      statusLabels: {
        DRAFT: 'Draft',
        ISSUED: 'Issued',
      },
      preview: 'Preview',
      printLetter: 'Print A4',
      validationTeacher: 'Teacher name is required (1–80 chars).',
      validationDuties: 'Duties description is required (1–2000 chars).',
      validationDate: 'Please select a valid date.',
      letterRefPrefix: 'REF. NO.',
      letterDatePrefix: 'Date:',
      letterToPrefix: 'To:',
      letterDearPrefix: 'Dear',
      letterSubjectPrefix: 'RE: APPOINTMENT AS',
      letterOpening:
        'I am pleased to formally inform you that school management has appointed you to serve as {ROLE} as outlined in this letter.',
      letterDutiesHeading: 'Key Duties and Responsibilities',
      letterEffectiveLabel: 'Effective Date',
      letterPeriodLabel: 'Term / Period',
      letterPhoneDirectiveTitle: 'MANDATORY EXAMINATION SECURITY DIRECTIVE',
      letterPhoneDirectiveBody:
        'All examination supervisors and invigilators must surrender and leave their mobile phones at the Academic Office before every examination session begins. Mobile phones are strictly prohibited inside examination rooms until all answer scripts have been collected and handed over.',
      letterPaymentHeading: 'Payment / Allowance Statement',
      letterPaymentBody:
        'For performing this duty under {BUDGET}, you shall be entitled to {AMOUNT} subject to school financial procedures and approval.',
      letterPaymentBodyNoBudget:
        'This duty carries an allowance entitlement in accordance with the approved examination budget.',
      letterClosingPara:
        'Please carry out these duties with integrity, professionalism, and adherence to all school regulations. We wish you every success in this assignment.',
      letterSignOff: 'Yours faithfully,',
      letterCopiedTo: 'CC:',
      copyAcademicOffice: 'Academic Office',
      copyStaffFile: 'Staff Personal File',
      colTeacher: 'Teacher',
      colRole: 'Role',
      colDate: 'Date',
      colPayment: 'Payment',
      colStatus: 'Status',
      colActions: 'Actions',
      settingsSaved: 'Role payment settings saved.',
      markIssued: 'Mark Issued',
      markDraft: 'Revert to Draft',
      batchDeletedSuccess: 'Selected duty letters deleted.',
      loadDefaultDuties: 'Load standard duties',
    },
  },
};
