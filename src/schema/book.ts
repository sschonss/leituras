import { z } from 'zod'

const statusSchema = z.enum(['lendo', 'proximas', 'quero_ler', 'lidos'])

export const bookImportSchema = z.object({
  id: z.string().optional(),
  isbn: z.string().optional().default(''),
  titulo: z.string().min(1),
  autores: z.union([z.string(), z.array(z.string())]).optional(),
  capa: z.string().optional().default(''),
  paginas: z.coerce.number().optional().default(0),
  editora: z.string().optional().default(''),
  publicado_em: z.string().optional().default(''),
  idioma: z.string().optional().default(''),
  categorias: z.union([z.string(), z.array(z.string())]).optional(),
  descricao: z.string().optional().default(''),
  status: statusSchema.optional().default('quero_ler'),
  ordem: z.coerce.number().optional().default(0),
  pagina_atual: z.coerce.number().optional().default(0),
  nota: z.union([z.coerce.number(), z.null()]).optional().default(null),
  resenha: z.string().optional().default(''),
  inicio: z.string().optional().default(''),
  fim: z.string().optional().default(''),
})

export const bookImportPayloadSchema = z.union([
  bookImportSchema,
  z.array(bookImportSchema),
])

export type BookImportInput = z.infer<typeof bookImportSchema>

export function normalizeAuthors(
  autores: string | string[] | undefined,
): string {
  if (!autores) return ''
  if (Array.isArray(autores)) return autores.join(', ')
  return autores
}

export function normalizeCategories(
  categorias: string | string[] | undefined,
): string {
  if (!categorias) return ''
  if (Array.isArray(categorias)) return categorias.join(', ')
  return categorias
}