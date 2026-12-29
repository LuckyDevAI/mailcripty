-- La concessione iniziale lasciava modificabili tutte le colonne: chi riceve può cambiare solo lo stato di lettura.
REVOKE UPDATE ON public.chat_messages FROM anon, authenticated;
GRANT UPDATE (read_at) ON public.chat_messages TO authenticated;