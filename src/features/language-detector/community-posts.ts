export interface CommunityPost {
  id: string
  author: string
  initials: string
  text: string
}

// Fictional, locally bundled posts. Language labels always come from the API.
export const communityPosts: readonly CommunityPost[] = [
  {
    id: 'garden',
    author: 'Lina',
    initials: 'LI',
    text: 'Am Samstag öffnen wir unseren Gemeinschaftsgarten für alle Nachbarn. Bringt gerne eine Tasse mit, wir kümmern uns um Kaffee und Kuchen. Auch wer nur kurz vorbeischauen möchte, ist herzlich willkommen!',
  },
  {
    id: 'bike',
    author: 'Mateo',
    initials: 'MA',
    text: '¿Alguien conoce un taller de bicicletas cerca del parque? Mi bicicleta necesita una revisión antes del fin de semana. Busco un lugar donde también puedan enseñarme a reparar un pinchazo.',
  },
  {
    id: 'books',
    author: 'Camille',
    initials: 'CA',
    text: 'Nous organisons un échange de livres dimanche après-midi dans la cour. Apportez un livre que vous avez aimé et repartez avec une nouvelle histoire. Les enfants sont les bienvenus aussi !',
  },
  {
    id: 'short',
    author: 'Alex',
    initials: 'AL',
    text: 'Hotel Central, 12 Avenida Bolivar, 3B',
  },
]
