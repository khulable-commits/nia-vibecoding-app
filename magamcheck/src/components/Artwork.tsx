const images = import.meta.glob<string>('../assets/artwork/*.svg', {
  eager: true,
  import: 'default',
  query: '?url',
})

export default function Artwork({ kind, className = '' }: { kind: string; className?: string }) {
  const source = images[`../assets/artwork/${kind}.svg`] || images['../assets/artwork/gift.svg']
  return <img className={`illustration ${className}`} src={source} alt="" draggable={false}/>
}
