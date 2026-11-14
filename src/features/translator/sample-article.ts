// Original fictional sample, bundled with the lesson rather than fetched.
export const sampleArticle = {
  title: 'Ein Wochenende ohne Eile',
  introduction:
    'Zwei Freunde, ein freier Samstag und kein fester Plan: ein erfundener Spaziergang durch Berlin, bei dem die kleinen Entdeckungen zählen.',
  paragraphs: [
    'Am Samstagmorgen treffen sich Lina und Emil vor einem kleinen Café in ihrer Straße. Die Stadt ist schon wach, doch die beiden haben es heute nicht eilig. Auf dem Tisch stehen zwei Tassen Kaffee und ein noch warmes Brötchen. Draußen fährt eine Straßenbahn vorbei. Lina steckt ihr Telefon in die Tasche und schlägt vor, einfach loszugehen. Zum ersten Mal seit Wochen müssen sie weder einen Termin erreichen noch eine lange Liste erledigen.',
    'Ihr Weg führt sie zu einem Wochenmarkt, der zwischen alten Bäumen aufgebaut ist. An einem Stand liegen Äpfel neben gelben Birnen, an einem anderen duftet es nach frischem Brot. Emil kauft ein Stück Käse für das spätere Picknick. Die Verkäuferin erzählt von ihrem frühen Morgen und empfiehlt dazu ein kräftiges Brot. Obwohl sie eigentlich nur schauen wollten, tragen die Freunde bald eine kleine Stofftasche voller guter Dinge mit sich.',
    'Gegen Mittag finden sie am Wasser eine freie Bank. Ein Fahrrad klingelt, Enten ziehen ihre Kreise und irgendwo übt jemand auf einer Trompete. Sie teilen das Brot und beobachten die Menschen auf dem gegenüberliegenden Ufer. Lina erzählt von einem Buch, das sie nicht mehr aus der Hand legen konnte. Emil hört zu und vergisst darüber fast seinen Käse. Es ist kühl im Schatten, aber in der Sonne bleiben sie gerne sitzen.',
    'Später überrascht sie ein kurzer Regenschauer. Sie flüchten in einen winzigen Buchladen, dessen Schaufenster sie sonst übersehen hätten. Zwischen Reiseberichten und gebrauchten Romanen entdecken sie eine alte Karte von Berlin. Einige Straßennamen sind ihnen vertraut, andere klingen völlig fremd. Der Besitzer zeigt ihnen eine eingezeichnete Brücke, die es längst nicht mehr gibt. Als der Regen aufhört, haben sie eine neue Geschichte und eine Postkarte für den Kühlschrank gefunden.',
    'Am Abend gehen sie auf einem anderen Weg nach Hause. Die Fenster der Häuser leuchten, vor einem Restaurant werden die letzten Stühle hereingetragen. Viel haben sie heute nicht geschafft, jedenfalls nichts, das auf einer Aufgabenliste stehen würde. Trotzdem fühlt sich der Tag ungewöhnlich reich an. Sie verabreden sich für den nächsten Samstag, diesmal ausdrücklich ohne Programm. Vielleicht nehmen sie dann die Straßenbahn bis zur Endstation und schauen, was dort auf sie wartet.',
  ],
} as const

export const articleBlocks = [
  sampleArticle.title,
  sampleArticle.introduction,
  ...sampleArticle.paragraphs,
]
