// The public header decoder is the same one used by the socket reader. Exercise
// it in memory, without a D-Bus daemon or a dependency on the host desktop.
macro_rules! header_tests {
    ($bus:ident) => {
        mod $bus {
            use ::$bus::{
                message::Header,
                zvariant::{serialized::Context, to_bytes, Value, LE},
            };

            fn decode(flags: u8, fields: Vec<(u8, Value<'_>)>) -> Result<(u8, u32), String> {
                let primary = (b'l', 2_u8, flags, 1_u8, 0_u32, 1_u32);
                let data = to_bytes(Context::new_dbus(LE, 0), &(primary, fields)).unwrap();
                let (header, _): (Header<'_>, _) =
                    data.deserialize().map_err(|error| error.to_string())?;
                Ok((
                    header.primary().flags().bits(),
                    header.reply_serial().map_or(0, |serial| serial.get()),
                ))
            }

            #[test]
            fn extensions_do_not_displace_known_fields() {
                for code in 10..=u8::MAX {
                    let fields = vec![
                        (code, Value::from("extension")),
                        (5, Value::from(42_u32)),
                        (code, Value::from(23_u64)),
                    ];
                    assert_eq!(decode(0, fields), Ok((0, 42)));
                }
            }

            #[test]
            fn flag_extensions_preserve_all_known_bits() {
                for flags in 0..=u8::MAX {
                    let fields = vec![(5, Value::from(42_u32))];
                    assert_eq!(decode(flags, fields), Ok((flags & 7, 42)));
                }
            }

            #[test]
            fn reserved_code_and_invalid_known_values_still_fail() {
                assert!(decode(0, vec![(0, Value::from(42_u32))]).is_err());
                assert!(decode(0, vec![(5, Value::from("wrong type"))]).is_err());
                assert!(decode(0, vec![(5, Value::from(0_u32))]).is_err());
            }
        }
    };
}

header_tests!(zbus4);
header_tests!(zbus5);
