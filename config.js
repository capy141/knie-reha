// Zugangsdaten der Cloud (Supabase > Project Settings > API).
// Der "anon public"-Schlüssel darf öffentlich sein; geschützt wird über die Datenbank-Regeln.
// Solange beides leer ist, läuft die App im Demo-Modus.
window.APP_CONFIG = {
  SUPABASE_URL: "https://jolyhxesjqfbntyjzdul.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_3V5wGsJnU2OI2rmgstiK6Q_CyGjkoDw",
  PRACTICE_NAME: "Köhler Praxis für Physiotherapie",
  PRACTICE_PHONE: "+49 371 666 0 44 11",   // Knopf "Anrufen"; leer = kein Knopf
  PRACTICE_WHATSAPP: "+49 371 666 0 44 11", // Knopf "WhatsApp"; leer = kein Knopf
  CHAT_TEST: true   // Hinweis "Testbetrieb" im Chat; erst nach Freigabe durch den Datenschutzbeauftragten auf false
};
