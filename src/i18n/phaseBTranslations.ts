import type { AttendanceStatus, AttendanceType, DayOfWeek, ExamStatus, Language, SmsType } from '../types/models';

export interface PhaseBTranslations {
  attendance: {
    title: string;
    subtitle: string;
    tabTake: string;
    tabHistory: string;
    dateLabel: string;
    classLabel: string;
    streamLabel: string;
    typeLabel: string;
    types: Record<AttendanceType, string>;
    statuses: Record<AttendanceStatus, string>;
    statusShort: Record<AttendanceStatus, string>;
    markAllPresent: string;
    notePlaceholder: string;
    saveBtn: string;
    updateBtn: string;
    printReport: string;
    smsAbsentees: string;
    noStudentsInClass: string;
    historyEmpty: string;
    savedMsg: string;
    deletedMsg: string;
    deleteConfirm: string;
    loadRecord: string;
    present: string;
    excused: string;
    absent: string;
    late: string;
    total: string;
    reportTitle: string;
    signatureTeacher: string;
    signatureHead: string;
    absenteeModalTitle: string;
    absenteeModalSubtitle: string;
    noAbsentees: string;
    noPhone: string;
    openSms: string;
    sendEhub: string;
    copyMsg: string;
    copied: string;
  };
  timetable: {
    title: string;
    subtitle: string;
    classLabel: string;
    autoGenerate: string;
    autoGenerateConfirm: string;
    printTimetable: string;
    addSlot: string;
    editSlot: string;
    day: string;
    period: string;
    subject: string;
    teacher: string;
    room: string;
    roomPlaceholder: string;
    time: string;
    days: Record<DayOfWeek, string>;
    dayShort: Record<DayOfWeek, string>;
    conflictError: string;
    breakLabel: string;
    needDataWarning: string;
    emptySlot: string;
    deleteConfirm: string;
    generatedSuccess: string;
    reportTitle: string;
    legendTitle: string;
  };
  exams: {
    title: string;
    subtitle: string;
    createExam: string;
    editExam: string;
    examTitle: string;
    examTitlePlaceholder: string;
    term: string;
    year: string;
    level: string;
    classLabel: string;
    status: string;
    statuses: Record<ExamStatus, string>;
    selectExam: string;
    noExamsTitle: string;
    noExamsDesc: string;
    selectSubjectsTitle: string;
    selectSubjectsHint: string;
    noSubjectsWarning: string;
    noStudentsWarning: string;
    saveResultsBtn: string;
    resultsSavedMsg: string;
    deleteExamConfirm: string;
    studentHeader: string;
    admHeader: string;
    totalHeader: string;
    avgHeader: string;
    gradeHeader: string;
    ptsHeader: string;
    divHeader: string;
    posHeader: string;
    remarksHeader: string;
    togglePublish: string;
    publish: string;
    unpublish: string;
    publishedSuccess: string;
    draftSuccess: string;
    keyboardHint: string;
  };
  results: {
    title: string;
    subtitle: string;
    filterExam: string;
    noResultsTitle: string;
    noResultsDesc: string;
    goToExams: string;
    printResults: string;
    summaryTitle: string;
    candidatesCount: string;
    classAverage: string;
    passRate: string;
    reportTitle: string;
    viewReportCard: string;
  };
  reportCards: {
    title: string;
    subtitle: string;
    selectExam: string;
    selectStudent: string;
    allStudentsOption: string;
    printSingle: string;
    printAll: string;
    noData: string;
    cardTitle: string;
    subjectColumn: string;
    marksColumn: string;
    gradeColumn: string;
    pointsColumn: string;
    remarksColumn: string;
    summaryTotal: string;
    summaryAverage: string;
    summaryPoints: string;
    summaryDivision: string;
    summaryPosition: string;
    summaryRemark: string;
    outOf: string;
    classTeacherSign: string;
    headTeacherSign: string;
    parentSign: string;
    dateLabel: string;
    gradingKeyTitle: string;
  };
  sms: {
    title: string;
    subtitle: string;
    tabResults: string;
    tabGeneral: string;
    tabSettings: string;
    tabHistory: string;
    modeTitle: string;
    modeRegular: string;
    modeRegularDesc: string;
    modeEhub: string;
    modeEhubDesc: string;
    selectExam: string;
    selectClass: string;
    allClasses: string;
    customMessageLabel: string;
    customMessagePlaceholder: string;
    recipientCount: string;
    sendBulkBtn: string;
    sendingProgress: string;
    openSimSms: string;
    copyMessage: string;
    copiedMsg: string;
    loggedMsg: string;
    ehubMissingConfig: string;
    ehubSuccessCount: string;
    ehubFailCount: string;
    settingsTitle: string;
    settingsHint: string;
    apiUrlLabel: string;
    apiUrlPlaceholder: string;
    apiKeyLabel: string;
    senderIdLabel: string;
    senderIdHint: string;
    saveSettings: string;
    clearSettings: string;
    settingsSaved: string;
    historySearch: string;
    historyEmpty: string;
    historyTypes: Record<SmsType, string>;
    recipientHeader: string;
    phoneHeader: string;
    typeHeader: string;
    messageHeader: string;
    dateHeader: string;
    deleteLogConfirm: string;
    noPhoneWarning: string;
    previewLabel: string;
    templateResultIntro: string;
    resultNoExam: string;
    charsCount: string;
  };
}

export const PHASE_B_TRANSLATIONS: Record<Language, PhaseBTranslations> = {
  SW: {
    attendance: {
      title: 'Mahudhurio',
      subtitle: 'Rekodi mahudhurio ya wanafunzi, hesabu jumla na uchapishe ripoti ya A4.',
      tabTake: 'Weka Mahudhurio',
      tabHistory: 'Historia',
      dateLabel: 'Tarehe',
      classLabel: 'Darasa',
      streamLabel: 'Mkondo',
      typeLabel: 'Aina ya Mahudhurio',
      types: {
        MORNING_PREPO: 'Prepo ya Asubuhi',
        EVENING_PREPO: 'Prepo ya Jioni',
        EMERGENCY_ROLLCALL: 'Ukaguzi wa Dharura',
        CLASS_MORNING: 'Darasa Asubuhi',
        CLASS_EVENING: 'Darasa Jioni',
        SUBJECT_ATTENDANCE: 'Mahudhurio ya Somo',
      },
      statuses: {
        PRESENT: 'Yupo',
        EXCUSED: 'Ruhusa',
        ABSENT: 'Hayupo',
        LATE: 'Amechelewa',
      },
      statusShort: {
        PRESENT: 'Y',
        EXCUSED: 'R',
        ABSENT: 'H',
        LATE: 'C',
      },
      markAllPresent: 'Weka Wote Yupo',
      notePlaceholder: 'Maoni (hiari)',
      saveBtn: 'Hifadhi Mahudhurio',
      updateBtn: 'Sasisha Mahudhurio',
      printReport: 'Chapisha A4',
      smsAbsentees: 'SMS Wasiofika',
      noStudentsInClass: 'Hakuna wanafunzi waliosajiliwa katika darasa hili.',
      historyEmpty: 'Hakuna rekodi za mahudhurio bado.',
      savedMsg: 'Mahudhurio yamehifadhiwa kikamilifu.',
      deletedMsg: 'Rekodi ya mahudhurio imefutwa.',
      deleteConfirm: 'Una uhakika unataka kufuta rekodi hii ya mahudhurio?',
      loadRecord: 'Fungua',
      present: 'Yupo',
      excused: 'Ruhusa',
      absent: 'Hayupo',
      late: 'Amechelewa',
      total: 'Jumla',
      reportTitle: 'RIPOTI YA MAHUDHURIO YA WANAFUNZI',
      signatureTeacher: 'Saini ya Mwalimu wa Darasa / Zamu',
      signatureHead: 'Saini ya Mkuu wa Shule',
      absenteeModalTitle: 'Tuma SMS kwa Wazazi wa Wasiofika',
      absenteeModalSubtitle: 'Tumia SMS ya kawaida ya SIM au eHub API.',
      noAbsentees: 'Hakuna mwanafunzi aliyekosekana kwenye rekodi hii.',
      noPhone: 'Hakuna namba',
      openSms: 'Fungua SMS',
      sendEhub: 'Tuma eHub',
      copyMsg: 'Nakili',
      copied: 'Imenakiliwa!',
    },
    timetable: {
      title: 'Ratiba ya Vipindi',
      subtitle: 'Panga vipindi P1–P8 (Jumatatu–Ijumaa) bila mgongano wa walimu.',
      classLabel: 'Chagua Darasa',
      autoGenerate: 'Tengeneza Kiotomatiki',
      autoGenerateConfirm: 'Hatua hii itabadilisha ratiba ya sasa ya darasa hili kwa vipindi vipya visivyo na mgongano wa walimu. Endelea?',
      printTimetable: 'Chapisha Ratiba (A4)',
      addSlot: 'Weka Kipindi',
      editSlot: 'Hariri Kipindi',
      day: 'Siku',
      period: 'Kipindi',
      subject: 'Somo',
      teacher: 'Mwalimu',
      room: 'Chumba (hiari)',
      roomPlaceholder: 'Mf. Lab 1, Chumba 4',
      time: 'Muda',
      days: {
        MON: 'Jumatatu',
        TUE: 'Jumanne',
        WED: 'Jumatano',
        THU: 'Alhamisi',
        FRI: 'Ijumaa',
      },
      dayShort: {
        MON: 'JTT',
        TUE: 'JNN',
        WED: 'JTN',
        THU: 'ALH',
        FRI: 'IJM',
      },
      conflictError: 'Mgongano wa mwalimu! Mwalimu huyu tayari ana kipindi siku na muda huo kwenye darasa:',
      breakLabel: 'MAPUMZIKO (10:40 – 11:00)',
      needDataWarning: 'Tafadhali sajili angalau darasa 1, somo 1, na mwalimu 1 kabla ya kupanga ratiba.',
      emptySlot: 'Ongeza',
      deleteConfirm: 'Futa kipindi hiki kwenye ratiba?',
      generatedSuccess: 'Ratiba imetengenezwa kiotomatiki:',
      reportTitle: 'RATIBA YA VIPINDI VYA MASOMO',
      legendTitle: 'Vifupisho vya Walimu na Masomo',
    },
    exams: {
      title: 'Mitihani & Ingiza Matokeo',
      subtitle: 'Unda mitihani na uingize alama kwa hesabu ya NECTA kiotomatiki.',
      createExam: 'Unda Mtihani',
      editExam: 'Hariri Mtihani',
      examTitle: 'Jina la Mtihani',
      examTitlePlaceholder: 'Mf. Mtihani wa Muhula wa 1',
      term: 'Muhula',
      year: 'Mwaka',
      level: 'Ngazi (NECTA)',
      classLabel: 'Darasa',
      status: 'Hali',
      statuses: {
        DRAFT: 'Rasimu',
        PUBLISHED: 'Imechapishwa',
      },
      selectExam: 'Chagua Mtihani',
      noExamsTitle: 'Hakuna Mitihani Bado',
      noExamsDesc: 'Unda mtihani wa kwanza kuanza kuingiza alama za wanafunzi.',
      selectSubjectsTitle: 'Masomo ya Mtihani Huu',
      selectSubjectsHint: 'Chagua masomo yatakayoingizwa alama kwenye jedwali hapa chini.',
      noSubjectsWarning: 'Ongeza masomo kwenye ukurasa wa Masomo kwanza.',
      noStudentsWarning: 'Hakuna wanafunzi kwenye darasa la mtihani huu.',
      saveResultsBtn: 'Hifadhi & Kokotoa Matokeo',
      resultsSavedMsg: 'Matokeo yamekokotolewa na kuhifadhiwa!',
      deleteExamConfirm: 'Futa mtihani huu pamoja na matokeo yake yote?',
      studentHeader: 'Mwanafunzi',
      admHeader: 'Usajili',
      totalHeader: 'Jumla',
      avgHeader: 'Wastani',
      gradeHeader: 'Daraja',
      ptsHeader: 'Pointi',
      divHeader: 'Div/Daraja',
      posHeader: 'Nafasi',
      remarksHeader: 'Maoni',
      togglePublish: 'Badili Hali',
      publish: 'Chapisha',
      unpublish: 'Rudisha Rasimu',
      publishedSuccess: 'Mtihani umechapishwa.',
      draftSuccess: 'Mtihani umerudishwa kuwa rasimu.',
      keyboardHint: 'Tumia Tab au mishale kuhamia seli inayofuata kwa haraka. Alama: 0–100.',
    },
    results: {
      title: 'Matokeo ya Shule',
      subtitle: 'Orodha ya nafasi, muhtasari wa Division / Madaraja na uchapishaji wa A4.',
      filterExam: 'Chagua Mtihani',
      noResultsTitle: 'Hakuna Matokeo Yaliyohifadhiwa',
      noResultsDesc: 'Ingiza na uhifadhi alama za wanafunzi kwenye ukurasa wa Mitihani.',
      goToExams: 'Ingiza Alama',
      printResults: 'Chapisha Matokeo (A4)',
      summaryTitle: 'Muhtasari wa Ufaulu',
      candidatesCount: 'Watahiniwa',
      classAverage: 'Wastani wa Darasa',
      passRate: 'Kiwango cha Ufaulu',
      reportTitle: 'ORODHA YA MATOKEO YA MTIHANI',
      viewReportCard: 'Ripoti',
    },
    reportCards: {
      title: 'Ripoti za Wanafunzi',
      subtitle: 'Ripoti binafsi za A4 zilizo tayari kuchapishwa na nembo ya shule.',
      selectExam: 'Chagua Mtihani',
      selectStudent: 'Chagua Mwanafunzi',
      allStudentsOption: 'Wanafunzi Wote (Chapisha Zote)',
      printSingle: 'Chapisha Ripoti',
      printAll: 'Chapisha Ripoti Zote',
      noData: 'Hakuna matokeo ya mtihani huu bado. Ingiza alama kwanza.',
      cardTitle: 'RIPOTI YA MAENDELEO YA MWANAFUNZI',
      subjectColumn: 'Somo',
      marksColumn: 'Alama',
      gradeColumn: 'Daraja',
      pointsColumn: 'Pointi',
      remarksColumn: 'Maoni',
      summaryTotal: 'Jumla ya Alama',
      summaryAverage: 'Wastani',
      summaryPoints: 'Pointi',
      summaryDivision: 'Division / Daraja',
      summaryPosition: 'Nafasi Darasani',
      summaryRemark: 'Maoni ya Jumla',
      outOf: 'kati ya',
      classTeacherSign: 'Saini ya Mwalimu wa Darasa',
      headTeacherSign: 'Saini ya Mkuu wa Shule',
      parentSign: 'Saini ya Mzazi / Mlezi',
      dateLabel: 'Tarehe',
      gradingKeyTitle: 'Mwongozo wa Madaraja (NECTA)',
    },
    sms: {
      title: 'SMS za Wazazi',
      subtitle: 'Tuma ripoti za matokeo au matangazo kwa SMS ya SIM au eHub Bulk API.',
      tabResults: 'Ripoti za Matokeo',
      tabGeneral: 'Tangazo la Jumla',
      tabSettings: 'Mipangilio ya eHub',
      tabHistory: 'Historia ya SMS',
      modeTitle: 'Njia ya Kutuma',
      modeRegular: 'SMS ya Kawaida (SIM)',
      modeRegularDesc: 'Inafungua app ya SMS ikiwa na namba na ujumbe tayari — bonyeza Tuma tu.',
      modeEhub: 'eHub Bulk SMS API',
      modeEhubDesc: 'Tuma kwa wazazi wengi moja kwa moja kupitia API yako iliyohifadhiwa kwenye kifaa hiki.',
      selectExam: 'Chagua Mtihani',
      selectClass: 'Chagua Darasa',
      allClasses: 'Madarasa Yote',
      customMessageLabel: 'Ujumbe kwa Wazazi',
      customMessagePlaceholder: 'Andika tangazo la shule hapa (herufi <= 600)...',
      recipientCount: 'Wapokeaji wenye namba',
      sendBulkBtn: 'Tuma kwa Wote (eHub)',
      sendingProgress: 'Inatuma...',
      openSimSms: 'Fungua SMS',
      copyMessage: 'Nakili',
      copiedMsg: 'Ujumbe umenakiliwa.',
      loggedMsg: 'Ujumbe umehifadhiwa kwenye historia.',
      ehubMissingConfig: 'Weka eHub API URL na API Key kwenye kichupo cha Mipangilio ya eHub kwanza.',
      ehubSuccessCount: 'Zimetumwa kikamilifu:',
      ehubFailCount: 'Zimeshindikana:',
      settingsTitle: 'Mipangilio ya eHub Bulk SMS (Kwenye Kifaa Hiki Pekee)',
      settingsHint: 'eHub API URL na API Key zinahifadhiwa kwenye localStorage ya kivinjari hiki pekee na KAMWE hazitumwi Firestore.',
      apiUrlLabel: 'eHub API URL',
      apiUrlPlaceholder: 'https://api.ehub.example/v1/sms/send',
      apiKeyLabel: 'eHub API Key',
      senderIdLabel: 'Sender ID (hutumia jina fupi la shule)',
      senderIdHint: 'Ikiachwa wazi, jina fupi la shule litatumika:',
      saveSettings: 'Hifadhi Kwenye Kifaa',
      clearSettings: 'Futa Mipangilio',
      settingsSaved: 'Mipangilio ya eHub imehifadhiwa kwenye kifaa hiki.',
      historySearch: 'Tafuta kwenye historia ya SMS...',
      historyEmpty: 'Hakuna SMS zilizorekodiwa bado.',
      historyTypes: {
        RESULT_REPORT: 'Matokeo',
        GENERAL: 'Jumla',
      },
      recipientHeader: 'Mpokeaji',
      phoneHeader: 'Simu',
      typeHeader: 'Aina',
      messageHeader: 'Ujumbe',
      dateHeader: 'Muda',
      deleteLogConfirm: 'Futa kumbukumbu hii ya SMS?',
      noPhoneWarning: 'Hakuna namba ya mzazi',
      previewLabel: 'Hakiki ya Ujumbe',
      templateResultIntro: 'Mzazi wa',
      resultNoExam: 'Chagua mtihani wenye matokeo ili kutengeneza ujumbe wa matokeo.',
      charsCount: 'herufi',
    },
  },
  EN: {
    attendance: {
      title: 'Attendance',
      subtitle: 'Take daily roll calls, track live counts, and print A4 reports.',
      tabTake: 'Take Attendance',
      tabHistory: 'History',
      dateLabel: 'Date',
      classLabel: 'Class',
      streamLabel: 'Stream',
      typeLabel: 'Attendance Type',
      types: {
        MORNING_PREPO: 'Morning Prepo',
        EVENING_PREPO: 'Evening Prepo',
        EMERGENCY_ROLLCALL: 'Emergency Roll Call',
        CLASS_MORNING: 'Class Morning',
        CLASS_EVENING: 'Class Evening',
        SUBJECT_ATTENDANCE: 'Subject Attendance',
      },
      statuses: {
        PRESENT: 'Present',
        EXCUSED: 'Excused',
        ABSENT: 'Absent',
        LATE: 'Late',
      },
      statusShort: {
        PRESENT: 'P',
        EXCUSED: 'E',
        ABSENT: 'A',
        LATE: 'L',
      },
      markAllPresent: 'Mark All Present',
      notePlaceholder: 'Note (optional)',
      saveBtn: 'Save Attendance',
      updateBtn: 'Update Attendance',
      printReport: 'Print A4',
      smsAbsentees: 'SMS Absentees',
      noStudentsInClass: 'No students are registered in this class yet.',
      historyEmpty: 'No attendance records saved yet.',
      savedMsg: 'Attendance saved successfully.',
      deletedMsg: 'Attendance record deleted.',
      deleteConfirm: 'Are you sure you want to delete this attendance record?',
      loadRecord: 'Open',
      present: 'Present',
      excused: 'Excused',
      absent: 'Absent',
      late: 'Late',
      total: 'Total',
      reportTitle: 'STUDENT ATTENDANCE REPORT',
      signatureTeacher: 'Class / Duty Teacher Signature',
      signatureHead: 'Head of School Signature',
      absenteeModalTitle: 'Notify Parents of Absent Students',
      absenteeModalSubtitle: 'Use Regular SIM SMS (pre-filled) or eHub Bulk API.',
      noAbsentees: 'No absent students in this attendance record.',
      noPhone: 'No phone',
      openSms: 'Open SMS',
      sendEhub: 'Send eHub',
      copyMsg: 'Copy',
      copied: 'Copied!',
    },
    timetable: {
      title: 'Timetable',
      subtitle: 'Schedule Periods 1–8 (Mon–Fri) with teacher double-booking checks.',
      classLabel: 'Select Class',
      autoGenerate: 'Auto-Generate Timetable',
      autoGenerateConfirm: 'This will replace this class’s current timetable with a fresh conflict-free schedule. Continue?',
      printTimetable: 'Print Timetable (A4)',
      addSlot: 'Add Period',
      editSlot: 'Edit Period',
      day: 'Day',
      period: 'Period',
      subject: 'Subject',
      teacher: 'Teacher',
      room: 'Room (optional)',
      roomPlaceholder: 'e.g. Lab 1, Room 4',
      time: 'Time',
      days: {
        MON: 'Monday',
        TUE: 'Tuesday',
        WED: 'Wednesday',
        THU: 'Thursday',
        FRI: 'Friday',
      },
      dayShort: {
        MON: 'MON',
        TUE: 'TUE',
        WED: 'WED',
        THU: 'THU',
        FRI: 'FRI',
      },
      conflictError: 'Teacher conflict! This teacher is already assigned at this day/period in:',
      breakLabel: 'BREAK (10:40 – 11:00)',
      needDataWarning: 'Please register at least 1 class, 1 subject, and 1 teacher before building a timetable.',
      emptySlot: 'Add',
      deleteConfirm: 'Remove this period from the timetable?',
      generatedSuccess: 'Timetable generated:',
      reportTitle: 'CLASS LESSON TIMETABLE',
      legendTitle: 'Teachers & Subjects Key',
    },
    exams: {
      title: 'Exams & Enter Results',
      subtitle: 'Create exams and enter marks with automatic NECTA grading.',
      createExam: 'Create Exam',
      editExam: 'Edit Exam',
      examTitle: 'Exam Title',
      examTitlePlaceholder: 'e.g. Term 1 Examination',
      term: 'Term',
      year: 'Year',
      level: 'Level (NECTA)',
      classLabel: 'Class',
      status: 'Status',
      statuses: {
        DRAFT: 'Draft',
        PUBLISHED: 'Published',
      },
      selectExam: 'Select Exam',
      noExamsTitle: 'No Exams Created',
      noExamsDesc: 'Create your first exam to start entering student marks.',
      selectSubjectsTitle: 'Subjects for This Exam',
      selectSubjectsHint: 'Toggle which subjects appear in the marks entry grid below.',
      noSubjectsWarning: 'Add subjects in the Subjects page first.',
      noStudentsWarning: 'No students are enrolled in this exam’s class.',
      saveResultsBtn: 'Compute & Save Results',
      resultsSavedMsg: 'Results computed and saved!',
      deleteExamConfirm: 'Delete this exam and all its saved results?',
      studentHeader: 'Student',
      admHeader: 'Adm No',
      totalHeader: 'Total',
      avgHeader: 'Average',
      gradeHeader: 'Grade',
      ptsHeader: 'Points',
      divHeader: 'Div/Grade',
      posHeader: 'Pos',
      remarksHeader: 'Remarks',
      togglePublish: 'Toggle Status',
      publish: 'Publish',
      unpublish: 'Revert to Draft',
      publishedSuccess: 'Exam published.',
      draftSuccess: 'Exam reverted to draft.',
      keyboardHint: 'Use Tab or arrow keys to move rapidly between cells. Scores: 0–100.',
    },
    results: {
      title: 'School Results',
      subtitle: 'Full ranked exam sheet, Division / Grade summary, and A4 print view.',
      filterExam: 'Select Exam',
      noResultsTitle: 'No Saved Results',
      noResultsDesc: 'Enter and save marks for an exam in Exams & Enter Results first.',
      goToExams: 'Enter Marks',
      printResults: 'Print Results (A4)',
      summaryTitle: 'Performance Summary',
      candidatesCount: 'Candidates',
      classAverage: 'Class Average',
      passRate: 'Pass Rate',
      reportTitle: 'EXAMINATION RESULTS SUMMARY',
      viewReportCard: 'Card',
    },
    reportCards: {
      title: 'Report Cards',
      subtitle: 'Clean printable A4 individual student report cards with school logo.',
      selectExam: 'Select Exam',
      selectStudent: 'Select Student',
      allStudentsOption: 'All Students (Print All)',
      printSingle: 'Print Report Card',
      printAll: 'Print All Cards',
      noData: 'No saved results for this exam yet. Enter marks first.',
      cardTitle: 'STUDENT ACADEMIC REPORT CARD',
      subjectColumn: 'Subject',
      marksColumn: 'Marks',
      gradeColumn: 'Grade',
      pointsColumn: 'Points',
      remarksColumn: 'Remarks',
      summaryTotal: 'Total Marks',
      summaryAverage: 'Average',
      summaryPoints: 'Points',
      summaryDivision: 'Division / Grade',
      summaryPosition: 'Class Position',
      summaryRemark: 'Overall Remark',
      outOf: 'of',
      classTeacherSign: 'Class Teacher Signature',
      headTeacherSign: 'Head of School Signature',
      parentSign: 'Parent / Guardian Signature',
      dateLabel: 'Date',
      gradingKeyTitle: 'NECTA Grading Scale',
    },
    sms: {
      title: 'Parent SMS',
      subtitle: 'Send result reports or announcements via SIM SMS or eHub Bulk API.',
      tabResults: 'Result Reports',
      tabGeneral: 'General SMS',
      tabSettings: 'eHub Settings',
      tabHistory: 'SMS History',
      modeTitle: 'Sending Mode',
      modeRegular: 'Regular SIM SMS',
      modeRegularDesc: 'Opens your Messages app with phone and full text pre-filled — just tap Send.',
      modeEhub: 'eHub Bulk SMS API',
      modeEhubDesc: 'Send directly to multiple parents using your locally stored eHub credentials.',
      selectExam: 'Select Exam',
      selectClass: 'Filter Class',
      allClasses: 'All Classes',
      customMessageLabel: 'Message to Parents',
      customMessagePlaceholder: 'Write your school announcement here (max 600 chars)...',
      recipientCount: 'Recipients with phone',
      sendBulkBtn: 'Send Bulk via eHub',
      sendingProgress: 'Sending...',
      openSimSms: 'Open SMS',
      copyMessage: 'Copy',
      copiedMsg: 'Message copied.',
      loggedMsg: 'Logged to SMS history.',
      ehubMissingConfig: 'Configure eHub API URL and API Key under eHub Settings first.',
      ehubSuccessCount: 'Sent successfully:',
      ehubFailCount: 'Failed:',
      settingsTitle: 'eHub Bulk SMS Settings (Local Browser Only)',
      settingsHint: 'Your eHub API URL and API Key are stored strictly in this browser’s localStorage and are NEVER saved to Firestore.',
      apiUrlLabel: 'eHub API URL',
      apiUrlPlaceholder: 'https://api.ehub.example/v1/sms/send',
      apiKeyLabel: 'eHub API Key',
      senderIdLabel: 'Sender ID (uses school short name)',
      senderIdHint: 'If left blank, your school short name will be used:',
      saveSettings: 'Save Locally',
      clearSettings: 'Clear Settings',
      settingsSaved: 'eHub settings saved locally in this browser.',
      historySearch: 'Search SMS history...',
      historyEmpty: 'No SMS messages logged yet.',
      historyTypes: {
        RESULT_REPORT: 'Result Report',
        GENERAL: 'General',
      },
      recipientHeader: 'Recipient',
      phoneHeader: 'Phone',
      typeHeader: 'Type',
      messageHeader: 'Message',
      dateHeader: 'Date',
      deleteLogConfirm: 'Delete this SMS log entry?',
      noPhoneWarning: 'Missing parent phone',
      previewLabel: 'Message Preview',
      templateResultIntro: 'Parent of',
      resultNoExam: 'Select an exam with saved results to compose result SMS messages.',
      charsCount: 'chars',
    },
  },
};
