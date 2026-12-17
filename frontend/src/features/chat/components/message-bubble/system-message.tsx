type SystemMessageProps = {
  body: string;
  messageId: string;
};

export function SystemMessage({ body, messageId }: SystemMessageProps) {
  return (
    <li data-message-id={messageId} className="flex justify-center">
      <p
        dir="auto"
        className="max-w-[80%] rounded-full bg-muted px-3 py-1 text-center text-xs leading-5 break-words whitespace-pre-wrap text-muted-foreground"
      >
        {body}
      </p>
    </li>
  );
}
