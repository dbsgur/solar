import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import ImageList from '@mui/material/ImageList';
import ImageListItem from '@mui/material/ImageListItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useDiaryToImages, useDiaryToText } from '~hooks';

const MAX_LENGTH = 2000;

function DiaryWriteScreen() {
  const [diary, setDiary] = useState('');
  const toText = useDiaryToText();
  const toImages = useDiaryToImages();

  const isEmpty = !diary.trim();
  const isBusy = toText.isPending || toImages.isPending;
  const error = toText.error ?? toImages.error;

  return (
    <Stack spacing={3}>
      <Typography variant="h4" fontWeight={800}>
        오늘의 일기 ✍️
      </Typography>

      <TextField
        multiline
        minRows={6}
        placeholder="오늘 있었던 일을 적어보세요…"
        value={diary}
        onChange={(e) => setDiary(e.target.value.slice(0, MAX_LENGTH))}
        helperText={`${diary.length} / ${MAX_LENGTH}`}
      />

      <Stack direction="row" spacing={1} flexWrap="wrap">
        <Button
          variant="contained"
          disabled={isEmpty || isBusy}
          onClick={() => {
            toImages.reset();
            toText.mutate({ diary, style: 'poem' });
          }}
        >
          시로 바꾸기
        </Button>
        <Button
          variant="outlined"
          disabled={isEmpty || isBusy}
          onClick={() => {
            toImages.reset();
            toText.mutate({ diary, style: 'rap' });
          }}
        >
          랩으로 바꾸기
        </Button>
        <Button
          variant="outlined"
          disabled={isEmpty || isBusy}
          onClick={() => {
            toText.reset();
            toImages.mutate(diary);
          }}
        >
          그림 그리기
        </Button>
      </Stack>

      {isBusy && <Alert severity="info">생성 중이에요…</Alert>}
      {error && <Alert severity="error">{error.message}</Alert>}

      {toText.data && (
        <Card variant="outlined">
          <CardContent>
            <Typography sx={{ whiteSpace: 'pre-wrap' }}>{toText.data}</Typography>
          </CardContent>
        </Card>
      )}

      {toImages.data && toImages.data.length > 0 && (
        <ImageList cols={3} gap={8}>
          {toImages.data.map((url) => (
            <ImageListItem key={url}>
              <img src={url} alt="일기로 그린 그림" loading="lazy" />
            </ImageListItem>
          ))}
        </ImageList>
      )}
    </Stack>
  );
}

export { DiaryWriteScreen };
