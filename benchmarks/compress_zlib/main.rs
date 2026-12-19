use flate2::{read::ZlibDecoder, write::ZlibEncoder, Compression};
use std::io::{Read, Write};

fn build_payload(n_records: usize) -> Vec<u8> {
    let prefixes: [&[u8]; 16] = [
        b"{\"svc\":\"auth\",\"ev\":\"login\",\"id\":",
        b"{\"svc\":\"auth\",\"ev\":\"token\",\"id\":",
        b"{\"svc\":\"bill\",\"ev\":\"order\",\"id\":",
        b"{\"svc\":\"bill\",\"ev\":\"invoi\",\"id\":",
        b"{\"svc\":\"edge\",\"ev\":\"route\",\"id\":",
        b"{\"svc\":\"edge\",\"ev\":\"cache\",\"id\":",
        b"{\"svc\":\"data\",\"ev\":\"query\",\"id\":",
        b"{\"svc\":\"data\",\"ev\":\"write\",\"id\":",
        b"{\"svc\":\"mail\",\"ev\":\"queue\",\"id\":",
        b"{\"svc\":\"mail\",\"ev\":\"bounc\",\"id\":",
        b"{\"svc\":\"push\",\"ev\":\"alert\",\"id\":",
        b"{\"svc\":\"push\",\"ev\":\"retry\",\"id\":",
        b"{\"svc\":\"srch\",\"ev\":\"index\",\"id\":",
        b"{\"svc\":\"srch\",\"ev\":\"match\",\"id\":",
        b"{\"svc\":\"sync\",\"ev\":\"delta\",\"id\":",
        b"{\"svc\":\"sync\",\"ev\":\"merge\",\"id\":",
    ];
    let suffixes: [&[u8]; 8] = [
        b"ok_200", b"ok_201", b"ok_204", b"er_400",
        b"er_404", b"er_429", b"er_500", b"er_503",
    ];
    let hex = b"0123456789abcdef";

    let mut raw: Vec<u8> = Vec::with_capacity(n_records * 64);
    let mut state: u64 = 0x1357_9bdf_2468_ace0;
    for i in 0..n_records {
        state = state
            .wrapping_mul(6364136223846793005)
            .wrapping_add(1442695040888963407);
        raw.extend_from_slice(prefixes[i & 15]);
        let hi = (state >> 32) as u32;
        for s in 0..8 {
            let shift = 28 - s * 4;
            raw.push(hex[((hi >> shift) & 15) as usize]);
        }
        raw.extend_from_slice(b",\"v\":");
        let mid = ((state >> 16) & 0xffff) as u32;
        for s in 0..4 {
            let shift = 12 - s * 4;
            raw.push(hex[((mid >> shift) & 15) as usize]);
        }
        raw.extend_from_slice(b",\"t\":\"");
        raw.extend_from_slice(suffixes[((state >> 8) & 7) as usize]);
        raw.extend_from_slice(b"\"}\n");
    }
    raw
}

fn fnv1a(data: &[u8]) -> u64 {
    let mut h: u64 = 14695981039346656037;
    for &b in data {
        h = (h ^ b as u64).wrapping_mul(1099511628211);
    }
    h
}

fn main() {
    let n_records: usize = 131_072; // 8 MiB
    let raw = build_payload(n_records);

    let mut enc = ZlibEncoder::new(Vec::with_capacity(raw.len() / 2), Compression::default());
    enc.write_all(&raw).unwrap();
    let compressed = enc.finish().unwrap();
    assert!(!compressed.is_empty() && compressed.len() < raw.len() / 2);

    let mut dec = ZlibDecoder::new(compressed.as_slice());
    let mut out: Vec<u8> = Vec::with_capacity(raw.len());
    dec.read_to_end(&mut out).unwrap();
    assert_eq!(out.len(), raw.len());

    let h = fnv1a(&out);
    println!("{}:{:016x}", out.len(), h);
}
